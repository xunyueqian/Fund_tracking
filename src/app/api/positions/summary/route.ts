import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const ARK_API_KEY = process.env.ARK_API_KEY!;
const CHAT_URL = "https://ark.cn-beijing.volces.com/api/v3/chat/completions";
const MODEL = "doubao-seed-1-6-vision-250815";

export async function GET(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const bloggerId = req.nextUrl.searchParams.get("blogger_id");
  if (!bloggerId) return NextResponse.json({ error: "blogger_id required" }, { status: 400 });

  // Fetch positions
  const { data: positions } = await supabase
    .from("positions")
    .select("*")
    .eq("blogger_id", bloggerId);

  if (!positions || positions.length === 0) {
    return NextResponse.json({
      summary: "暂无持仓数据",
      total_amount: 0,
      total_count: 0,
    });
  }

  // Calculate stats
  const totalAmount = positions.reduce((s, p) => s + Number(p.amount), 0);
  const sectors = new Map<string, { count: number; amount: number }>();
  positions.forEach((p) => {
    const key = p.primary_sector || p.sector || "其他";
    const entry = sectors.get(key) || { count: 0, amount: 0 };
    entry.count++;
    entry.amount += Number(p.amount);
    sectors.set(key, entry);
  });

  // Build summary text
  const sectorDetails = Array.from(sectors.entries())
    .sort((a, b) => b[1].amount - a[1].amount)
    .map(
      ([name, s]) =>
        `${name}：${s.count}只基金，金额${s.amount.toLocaleString()}元（占比${totalAmount > 0 ? ((s.amount / totalAmount) * 100).toFixed(1) : 0}%）`
    )
    .join("；");

  const posList = positions
    .map((p) => `[${p.primary_sector || p.sector || "未分类"}] ${p.fund_name}（${p.fund_code}）¥${Number(p.amount).toLocaleString()}`)
    .join("\n");

  try {
    const res = await fetch(CHAT_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${ARK_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [{
          role: "user",
          content: `你是基金持仓分析助手。请基于以下持仓数据，用2-3句话概括这位博主持仓的整体特征：

持仓总数：${positions.length}只基金
持仓总金额：¥${totalAmount.toLocaleString()}元
行业分布：${sectorDetails}
持仓明细：
${posList}

请从以下角度简要分析（纯文本，不超过150字）：
1. 持仓集中度：最大的行业是什么，占比多少
2. 投资风格：偏向哪个方向（科技成长/价值蓝筹/均衡分散/行业轮动等）
3. 风险特征：集中还是分散

回复纯文本，不要JSON格式。`,
        }],
        max_tokens: 500,
        temperature: 0.5,
      }),
    });

    const data = await res.json();
    const summary = data.choices?.[0]?.message?.content ?? "";

    return NextResponse.json({
      summary,
      total_amount: totalAmount,
      total_count: positions.length,
      sectors: Object.fromEntries(sectors),
    });
  } catch {
    return NextResponse.json({
      summary: `持仓${positions.length}只基金，总金额¥${totalAmount.toLocaleString()}。${sectorDetails}`,
      total_amount: totalAmount,
      total_count: positions.length,
      sectors: Object.fromEntries(sectors),
    });
  }
}
