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

  // 1. Fetch article HTML
  let rawText = "";
  const images: string[] = [];
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" },
    });
    const html = await res.text();
    const $ = cheerio.load(html);
    rawText = $("#js_content").text() || $("article").text() || $("body").text();
    $("img").each((_, el) => {
      const src = $(el).attr("data-src") || $(el).attr("src");
      if (src) images.push(src);
    });
  } catch {
    rawText = "";
  }

  // 2. OCR images in parallel (limit to 5)
  const ocrResults = await Promise.all(
    images.slice(0, 5).map(async (imgUrl) => {
      try {
        return await ocrImage(imgUrl);
      } catch {
        return "";
      }
    })
  );
  const ocrText = ocrResults.filter(Boolean).join("\n---\n");

  // 3. AI analysis
  const fullText = `${rawText}\n\n图片文字内容：\n${ocrText}`;
  let summary = "";
  let viewpoint = "";
  let operation = "";
  if (fullText.trim()) {
    try {
      const analysis = await analyzeArticle(fullText);
      summary = analysis.summary ?? "";
      viewpoint = analysis.viewpoint ?? "";
      operation = analysis.operation ?? "";
    } catch {}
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
