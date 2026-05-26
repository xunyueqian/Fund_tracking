import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ocrImage, analyzeArticle } from "@/lib/ai";
import * as cheerio from "cheerio";

export async function GET(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const date = req.nextUrl.searchParams.get("date");
  const bloggerId = req.nextUrl.searchParams.get("blogger_id");
  const limit = parseInt(req.nextUrl.searchParams.get("limit") ?? "50");

  const { data: userBloggers } = await supabase
    .from("bloggers")
    .select("id")
    .eq("user_id", user.id);
  const bloggerIds = (userBloggers ?? []).map((b) => b.id);
  if (bloggerIds.length === 0) return NextResponse.json([]);

  let query = supabase
    .from("articles")
    .select("*, blogger:blogger_id(name)")
    .in("blogger_id", bloggerIds)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (date) query = query.eq("published_at", date);
  if (bloggerId) query = query.eq("blogger_id", bloggerId);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const articles = (data ?? []).map((a: Record<string, unknown>) => ({
    ...a,
    blogger_name: (a.blogger as Record<string, unknown> | null)?.name ?? "",
    blogger: undefined,
  }));

  return NextResponse.json(articles);
}

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { url, blogger_id, published_at } = await req.json();

  // 1. Fetch article HTML + collect images with nearby text context
  let rawText = "";
  const imageTasks: Array<{ url: string; context: string }> = [];
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      },
    });
    const html = await res.text();
    const $ = cheerio.load(html);

    const $content = $("#js_content, .rich_media_content");
    const $root = $content.length ? $content : $("body");

    // Extract full text
    rawText = $root.text().replace(/\s+/g, " ").trim();

    // Walk children: track section-level context for each image
    // Section context = [section heading] + [paragraph text]
    let sectionHeading = "";
    let lastParagraph = "";
    const visited = new Set<string>();

    $root.find("*").each((_, el) => {
      const $el = $(el);
      const tag = el.tagName?.toLowerCase();

      // Detect section headings: bold text, or text ending with "："
      if (tag === "strong" || tag === "b") {
        const t = $el.text().trim();
        if (t && (t.includes("：") || t.includes(":") || t.length < 20)) {
          sectionHeading = t;
        }
      }

      // Update context when we see text in block elements
      if (tag === "p" || tag === "section" || tag === "div" || tag === "span" || tag === "h1" || tag === "h2" || tag === "blockquote") {
        const t = $el.clone().children("img, br").remove().end().text().trim();
        if (t && t.length > 5) {
          // Check if this paragraph starts a new section (e.g., "机器人：...")
          const colonIdx = t.indexOf("：");
          if (colonIdx > 0 && colonIdx < 15) {
            sectionHeading = t.slice(0, colonIdx + 1);
          }
          lastParagraph = t;
        }
      }

      // Collect images with combined section context
      if (tag === "img") {
        const src = $el.attr("data-src") || $el.attr("src");
        if (!src || visited.has(src)) return;
        const w = parseInt($el.attr("data-w") || $el.attr("width") || "0");
        const h = parseInt($el.attr("data-h") || $el.attr("height") || "0");
        if (w && h && (w < 80 || h < 80)) return;
        visited.add(src);
        // Combine section heading + paragraph for richer context
        const fullContext = sectionHeading
          ? `[${sectionHeading}] ${lastParagraph}`
          : lastParagraph;
        imageTasks.push({ url: src, context: fullContext });
      }
    });

    console.log(`Article fetch: ${rawText.length} chars, ${imageTasks.length} images with context`);
  } catch (e) {
    console.error("Article fetch failed:", e);
    rawText = "";
  }

  // 2. OCR images in parallel with context
  const ocrResults = await Promise.all(
    imageTasks.slice(0, 8).map(async ({ url: imgUrl, context }) => {
      try {
        return await ocrImage(imgUrl, context || undefined);
      } catch (e) {
        console.error("OCR failed for", imgUrl.slice(0, 80), ":", String(e).slice(0, 100));
        return "";
      }
    })
  );
  const ocrText = ocrResults.filter(Boolean).join("\n---\n");

  // 3. AI analysis
  const fullText = [rawText, ocrText].filter(Boolean).join("\n\n图片文字内容：\n");
  let summary = "";
  let viewpoint = "";
  let operation = "";
  if (fullText.trim()) {
    try {
      const analysis = await analyzeArticle(fullText);
      summary = analysis.summary ?? "";
      viewpoint = analysis.viewpoint ?? "";
      operation = analysis.operation ?? "";
    } catch (e) {
      console.error("AI analysis failed:", e);
    }
  } else {
    console.warn("No text content to analyze (both rawText and ocrText are empty)");
  }

  // 4. Save to DB
  const { data, error } = await supabase.from("articles").insert({
    blogger_id,
    url,
    published_at,
    raw_text: rawText.slice(0, 10000),
    ocr_text: ocrText.slice(0, 10000),
    summary,
    viewpoint,
    operation,
  }).select().single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json(data, { status: 201 });
}
