import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import OpenAI from "openai";

export async function GET(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const date = req.nextUrl.searchParams.get("date");
  const bloggerIds = req.nextUrl.searchParams.get("blogger_ids")?.split(",") ?? [];

  if (!date || bloggerIds.length < 2) {
    return NextResponse.json(
      { error: "Need date and at least 2 blogger_ids" },
      { status: 400 }
    );
  }

  const { data: articles } = await supabase
    .from("articles")
    .select("*, blogger:blogger_id(name)")
    .eq("published_at", date)
    .in("blogger_id", bloggerIds);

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
    const client = new OpenAI({
      apiKey: process.env.DASHSCOPE_API_KEY,
      baseURL: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    });
    const response = await client.chat.completions.create({
      model: "qwen-max",
      messages: [
        {
          role: "user",
          content: `请对比以下多位基金博主的观点，输出两段：

共同观点：归纳多位博主一致看好的行业/方向、一致的操作建议
分歧观点：归纳博主之间观点的差异和矛盾之处

请用JSON格式输出，字段为 common_points, divergent_points。

${comparisonText}`,
        },
      ],
      temperature: 0.3,
      response_format: { type: "json_object" },
    });
    const result = JSON.parse(response.choices[0].message.content ?? "{}");
    commonPoints = result.common_points ?? "";
    divergentPoints = result.divergent_points ?? "";
  } catch {}

  return NextResponse.json({
    articles: articlesWithNames,
    common_points: commonPoints,
    divergent_points: divergentPoints,
  });
}
