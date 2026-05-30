import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const ARK_API_KEY = process.env.ARK_API_KEY!;
const CHAT_URL = "https://ark.cn-beijing.volces.com/api/v3/chat/completions";
const MODEL = "doubao-seed-1-6-vision-250815";

async function comparePrompt(prompt: string): Promise<string> {
  const res = await fetch(CHAT_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${ARK_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: "user", content: prompt }],
      max_tokens: 2000,
      temperature: 0.3,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error("Compare API error:", res.status, errText);
    return "";
  }

  const data = await res.json();

  // OpenAI-compatible format
  if (data.choices?.[0]?.message?.content) {
    return data.choices[0].message.content;
  }

  // Fallback: responses format
  const output = data.output?.[0]?.content
    ?.filter((c: { type: string }) => c.type === "output_text")
    .map((c: { text?: string }) => c.text ?? "")
    .join("\n") ?? "";

  return output;
}

export async function GET(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const date = req.nextUrl.searchParams.get("date");
  const bloggerIds = req.nextUrl.searchParams.get("blogger_ids")?.split(",") ?? [];

  if (bloggerIds.length < 2) {
    return NextResponse.json(
      { error: "Need at least 2 blogger_ids" },
      { status: 400 }
    );
  }

  let query = supabase
    .from("articles")
    .select("*, blogger:blogger_id(name)")
    .in("blogger_id", bloggerIds)
    .order("published_at", { ascending: false })
    .limit(20);

  if (date) query = query.eq("published_at", date);

  const { data: articles } = await query;

  if (!articles || articles.length < 2) {
    return NextResponse.json({
      articles: articles ?? [],
      common_points: "",
      divergent_points: "",
    });
  }

  const articlesWithNames = articles.map((a) => ({
    ...a,
    blogger_name: (a.blogger as Record<string, unknown> | null)?.name ?? "",
    blogger: undefined,
  }));

  const comparisonText = articlesWithNames
    .map(
      (a) =>
        `【${a.blogger_name}】\n观点：${a.viewpoint ?? "无"}\n操作：${a.operation ?? "无"}`
    )
    .join("\n\n");

  let commonPoints = "";
  let divergentPoints = "";
  try {
    const result = await comparePrompt(
      `请对比以下多位基金博主的观点，输出两段纯文本（不要嵌套JSON对象或数组）：

共同观点：用纯文本段落归纳多位博主一致看好的行业/方向、一致的操作建议，每点一行用"• "开头。

分歧观点：用纯文本段落归纳博主之间观点的差异和矛盾之处，每点一行用"• "开头。

请严格用以下JSON格式输出：{"common_points":"纯文本","divergent_points":"纯文本"}
common_points和divergent_points的值必须是纯文本字符串，禁止嵌套对象或数组！

${comparisonText}`
    );

    // Clean markdown and parse
    const BACKTICK = String.fromCharCode(96);
    const cleaned = result
      .replace(/\*\*(.*?)\*\*/g, "$1")
      .replace(new RegExp(BACKTICK + "{3}json\\s*", "gi"), "")
      .replace(new RegExp(BACKTICK + "{3}\\s*", "g"), "")
      .replace(/^[^{]+/, "")
      .replace(/[^}]+$/, "");

    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      // Handle both string and object format
      commonPoints = typeof parsed.common_points === "string"
        ? parsed.common_points
        : JSON.stringify(parsed.common_points, null, 2);
      divergentPoints = typeof parsed.divergent_points === "string"
        ? parsed.divergent_points
        : JSON.stringify(parsed.divergent_points, null, 2);
    }
  } catch (e) {
    console.error("Compare analysis failed:", e);
  }

  return NextResponse.json({
    articles: articlesWithNames,
    common_points: commonPoints,
    divergent_points: divergentPoints,
  });
}
