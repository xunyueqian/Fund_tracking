import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.DASHSCOPE_API_KEY,
  baseURL: "https://dashscope.aliyuncs.com/compatible-mode/v1",
});

export async function ocrImage(imageUrl: string): Promise<string> {
  const response = await client.chat.completions.create({
    model: "qwen-vl-max",
    messages: [
      {
        role: "user",
        content: [
          { type: "image_url", image_url: { url: imageUrl } },
          {
            type: "text",
            text: "请提取这张图片中的所有文字内容。直接输出文字，不要添加额外说明。",
          },
        ],
      },
    ],
    max_tokens: 2000,
  });
  return response.choices[0].message.content ?? "";
}

export async function analyzeArticle(
  text: string
): Promise<{ summary: string; viewpoint: string; operation: string }> {
  const prompt = `请分析以下基金相关文章内容，输出三个部分：

1. 摘要：用一段话概括文章核心内容（不超过200字）
2. 核心观点：列出文章的核心观点和市场判断（每条一行，用项目符号）
3. 操作建议：提取文章中提到的具体操作建议（如加仓/减仓/调仓），如果没有则写"无"

请用JSON格式输出，字段为 summary, viewpoint, operation。

文章内容：
${text.slice(0, 8000)}`;

  const response = await client.chat.completions.create({
    model: "qwen-max",
    messages: [{ role: "user", content: prompt }],
    temperature: 0.3,
    response_format: { type: "json_object" },
  });

  const content = response.choices[0].message.content ?? "{}";
  return JSON.parse(content);
}
