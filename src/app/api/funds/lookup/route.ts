import { NextRequest, NextResponse } from "next/server";

// Secondary sector → keyword patterns
const SECTOR_PATTERNS: Array<[RegExp, string]> = [
  [/科创|科创板|科创50|科创100/, "科创板"],
  [/半导体|芯片|集成电路/, "半导体"],
  [/人工智能|AI|机器人/, "人工智能"],
  [/新能源|光伏|电池|锂电|储能|新能源车|碳中和/, "新能源"],
  [/医药|医疗|创新药|生物医药|中药|医械/, "医药"],
  [/消费|白酒|食品|饮料|家电/, "消费"],
  [/军工|国防|航天|卫星/, "军工"],
  [/证券|券商/, "券商"],
  [/银行/, "银行"],
  [/保险/, "保险"],
  [/地产|房地产/, "地产"],
  [/煤炭|能源/, "能源"],
  [/有色|矿产|黄金|稀土/, "有色金属"],
  [/传媒|游戏|动漫|影视/, "传媒"],
  [/计算机|软件|云计算|大数据/, "计算机"],
  [/通信|5G/, "通信"],
  [/电力|公用事业|环保/, "公用事业"],
  [/汽车|智能汽车/, "汽车"],
  [/化工/, "化工"],
  [/农业|农牧/, "农业"],
  [/基建|建材|建筑/, "基建"],
  [/港股|恒生/, "港股"],
  [/美股|纳斯达克|标普/, "美股"],
  [/债券|债|信用债|利率债/, "债券"],
  [/黄金/, "黄金"],
  [/油气|石油/, "油气"],
  [/创业板/, "创业板"],
  [/沪深300|上证50|中证500|中证1000/, "宽基指数"],
  [/ETF联接|ETF/, "指数基金"],
];

// Primary sector grouping
const PRIMARY_MAP: Record<string, string> = {
  "科创板": "科技",
  "半导体": "科技",
  "人工智能": "科技",
  "计算机": "科技",
  "通信": "科技",
  "创业板": "科技",
  "宽基指数": "科技",
  "指数基金": "科技",
  "新能源": "新能源",
  "汽车": "新能源",
  "医药": "医药",
  "消费": "消费",
  "传媒": "消费",
  "农业": "消费",
  "券商": "金融",
  "银行": "金融",
  "保险": "金融",
  "军工": "军工",
  "能源": "资源",
  "煤炭": "资源",
  "有色金属": "资源",
  "黄金": "资源",
  "油气": "资源",
  "化工": "资源",
  "地产": "地产基建",
  "基建": "地产基建",
  "公用事业": "地产基建",
  "港股": "海外",
  "美股": "海外",
  "债券": "固收",
  "其他": "其他",
};

function guessSectors(name: string): { primary: string; secondary: string } {
  let secondary = "其他";
  for (const [pattern, sector] of SECTOR_PATTERNS) {
    if (pattern.test(name)) {
      secondary = sector;
      break;
    }
  }
  const primary = PRIMARY_MAP[secondary] ?? "其他";
  return { primary, secondary };
}

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  if (!code || !/^\d{6}$/.test(code)) {
    return NextResponse.json({ error: "请输入6位基金代码" }, { status: 400 });
  }

  let name = "";

  // 1. Try 天天基金 real-time API (works for domestic funds)
  try {
    const res = await fetch(`https://fundgz.1234567.com.cn/js/${code}.js`, {
      headers: { Referer: "https://fund.eastmoney.com/" },
    });
    const text = await res.text();
    const jsonMatch = text.match(/\{[\s\S]+\}/); // + requires at least one key-value pair
    if (jsonMatch) {
      const data = JSON.parse(jsonMatch[0]);
      name = data.name || "";
    }
  } catch { /* fall through */ }

  // 2. Fallback: EastMoney search API (covers QDII, overseas, index, etc.)
  if (!name) {
    try {
      const res = await fetch(
        `https://fundsuggest.eastmoney.com/FundSearch/api/FundSearchAPI.ashx?m=1&key=${code}`,
        { headers: { Referer: "https://fund.eastmoney.com/" } }
      );
      const data = await res.json();
      const match = data?.Datas?.find((d: { CODE: string }) => d.CODE === code);
      name = match?.NAME || "";
    } catch { /* fall through */ }
  }

  if (!name) {
    return NextResponse.json({ error: "未找到该基金" }, { status: 404 });
  }

  const { primary, secondary } = guessSectors(name);

  return NextResponse.json({ code, name, primary_sector: primary, sector: secondary });
}
