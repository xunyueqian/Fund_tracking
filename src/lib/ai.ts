const ARK_API_KEY = process.env.ARK_API_KEY!;
const MODEL = "doubao-seed-1-6-vision-250815";
const BASE_URL = "https://ark.cn-beijing.volces.com/api/v3/chat/completions";

// ── unified API call ──

async function callArk(
  messages: Array<{ role: string; content: unknown }>,
  maxTokens = 2000
): Promise<string> {
  const res = await fetch(BASE_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${ARK_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model: MODEL, messages, max_tokens: maxTokens, temperature: 0.3 }),
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error("Ark API error:", res.status, errText.slice(0, 300));
    throw new Error(`Ark API ${res.status}`);
  }

  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? "";
}

// ── image download ──

async function downloadImage(url: string): Promise<{ mime: string; data: string }> {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      Referer: "https://mp.weixin.qq.com/",
    },
  });

  if (!res.ok) throw new Error(`Download failed: ${res.status}`);

  const contentType = res.headers.get("content-type") ?? "image/jpeg";
  const buf = Buffer.from(await res.arrayBuffer());
  const b64 = buf.toString("base64");

  return { mime: contentType, data: b64 };
}

// ── filter: check if OCR text contains actual fund operations (not just market data) ──

const OP_KEYWORDS = /(?:买入|卖出|加仓|减仓|建仓|清仓|调仓|定投|申购|赎回|上车|止盈|止损|持有不动|继续持有|追加|观望|不操作|操作建议|今日操作|实盘|组合调整)/;

function isOperationContent(text: string): boolean {
  return OP_KEYWORDS.test(text);
}

// ── public API ──

export async function ocrImage(imageUrl: string, context?: string): Promise<string> {
  let imageB64: { mime: string; data: string };
  try {
    imageB64 = await downloadImage(imageUrl);
  } catch (e) {
    console.error("Image download failed:", String(e).slice(0, 100));
    return "";
  }

  const sectionLabel = context?.match(/^\[(.+?)\]/)?.[1] ?? "";

  const contextHint = context
    ? `\n【重要】这张图片所属的文章段落标题是「${sectionLabel || "未知"}」。段落内容：${context.slice(context.indexOf("]") + 1, 350)}`
    : "";

  const result = await callArk([
    {
      role: "user",
      content: [
        { type: "image_url", image_url: { url: `data:${imageB64.mime};base64,${imageB64.data}` } },
        {
          type: "text",
          text: `你是一个基金投资文章图片识别器。请判断这张图片的类型：

如果图片是【行情截图、股价走势、ETF涨跌幅列表、收益率排名、K线图、财经新闻截图】等不含投资操作的内容，请只回复：SKIP

如果图片是【实盘操作记录、交易截图、定投计划、持仓调整表格、买卖清单】等包含具体投资操作的内容，请提取所有文字。特别注意：
- 这张图片属于文章段落「${sectionLabel || "未知"}」，请以该段落标题作为板块名称
- 不要将这张图片的操作归入其他段落
- 操作类型（买入/卖出/加仓/减仓/定投）
- 金额或份额（每个数字都要提取）
- 产品/ETF名称或代码${contextHint}`,
        },
      ],
    },
  ], 2000);

  // Filter: only keep operation-related results
  if (!isOperationContent(result)) {
    console.log("Image filtered out (market data, not operation):", result.slice(0, 80));
    return "";
  }

  return result;
}

export async function analyzeArticle(
  text: string
): Promise<{ summary: string; viewpoint: string; operation: string }> {
  const prompt = `你是一个基金投资分析助手。分析以下文章（含正文和图片提取的操作信息），严格按照示例格式输出。

【输出示例 - 必须严格模仿此格式】
{
"summary":"文章分析当日行情分化，AI硬件、半导体、煤炭大涨，航天和机器人题材表现平平。解读煤炭因安全检查供给收缩、AI硬件承接力强等逻辑，给出定投双创50、科创AI、机器人、AI硬件的操作。图片操作：定投博时上证科创板人工智能ETF（11323.95元）、买入招商中证科创创业50ETF联接C（5000元）。",
"viewpoint":"• 当日行情分化，AI硬件、半导体、煤炭大涨，航天和机器人题材表现平平。\\n• 煤炭因规模化安全检查短期供给收缩，今日大涨。\\n• AI硬件承接力强，今年是其行情，可定投分批上车。\\n• 科创AI是半导体+AI应用，重仓国产算力标的，科技行情下会继续表现。",
"operation":"• 【科创人工智能】观点：半导体+AI应用，重仓国产算力标的，科技行情下继续表现；操作：定投，产品：博时上证科创板人工智能ETF，金额11,323.95元。\\n• 【双创50】观点：选取科创板和创业板前50科技大票，上周建底仓，适合继续定投；操作：定投，产品：招商中证科创创业50ETF联接C，金额5,000.00元。\\n• 【AI硬件】观点：布局AI算力上游硬件及半导体产业链，今年是其行情，上周建仓；操作：定投，产品：恒越成长精选混合C，金额5,661.97元。"
}

【格式规则】
- 回复必须是一个合法的JSON对象，字段名固定为 summary、viewpoint、operation
- 所有字段值必须是纯文本字符串，绝对禁止嵌套JSON或数组
- 禁止使用markdown语法（加粗、代码块等）
- 禁止输出示例中不存在的字段或额外解释文字

【各字段要求】
- summary：一段话概括（不超过200字），包含图片操作摘要
- viewpoint：每个观点一行，以"• "开头，\\n换行
- operation：每条操作一行，以"• "开头，\\n换行，精确格式：
  • 【板块名称】观点：xxx；操作：买入/卖出/定投/加仓/减仓，产品：完整产品名称，金额：XX元
  如果某操作的产品名或金额未提及，写"产品：未标注"或"金额：未标注"

【关键规则 - 必须遵守】
- 每张图片的OCR结果属于哪个板块，必须严格按照图片的「所属段落标题」来归类
- 不要把电池板块图片里的基金（如鹏华碳中和）错误归到机器人板块
- 不要把机器人板块图片里的基金错误归到其他板块
- 如果图片OCR标注了段落标题，请100%信任该标注

文章内容（含段落标题标注）：
${text.slice(0, 10000)}`;

  const result = await callArk([{ role: "user", content: prompt }], 4000);

  const BACKTICK = String.fromCharCode(96);

  // Clean up before parsing: strip markdown bold, code fences, extra commentary
  let cleaned = result
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(new RegExp(BACKTICK + "{3}json\\s*", "gi"), "")
    .replace(new RegExp(BACKTICK + "{3}\\s*", "g"), "")
    .replace(/^[^{]+/, "")
    .replace(/[^}]+$/, "");

  // Parse top-level JSON
  const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        summary: String(parsed.summary ?? ""),
        viewpoint: String(parsed.viewpoint ?? ""),
        operation: Array.isArray(parsed.operation)
          ? parsed.operation.map(formatOpItem).join("\n")
          : String(parsed.operation ?? ""),
      };
    } catch (e) {
      console.error("JSON parse failed, raw:", result.slice(0, 500));
    }
  }
  return { summary: result, viewpoint: "", operation: "" };
}

function formatOpItem(op: Record<string, unknown>): string {
  const name = op["fund/section"] || op["name"] || op["板块"] || "";
  const opinion = op["opinion"] || op["观点"] || "";
  const action = op["operation"] || op["操作"] || "";
  const product = op["product"] || op["产品"] || "";
  const amount = op["amount"] || op["金额"] || "";
  if (name && action) {
    let line = `• 【${name}】`;
    if (opinion) line += `观点：${opinion}；`;
    line += `操作：${action}`;
    if (product) line += `，产品：${product}`;
    if (amount) line += `，金额：${amount}`;
    else line += "，金额：未标注";
    return line;
  }
  return `• ${JSON.stringify(op)}`;
}
