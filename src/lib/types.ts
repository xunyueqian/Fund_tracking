export interface Blogger {
  id: string;
  user_id: string;
  name: string;
  bio: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface Position {
  id: string;
  blogger_id: string;
  fund_code: string;
  fund_name: string;
  primary_sector: string | null;
  sector: string | null; // secondary sector
  amount: number;
  sort_order: number;
  updated_at: string;
}

export interface Article {
  id: string;
  blogger_id: string;
  url: string;
  raw_text: string | null;
  ocr_text: string | null;
  summary: string | null;
  viewpoint: string | null;
  operation: string | null;
  published_at: string;
  created_at: string;
}

export interface HomeStats {
  today_blogger_count: number;
  total_blogger_count: number;
  total_amount: number;
}

export interface CompareResult {
  date: string;
  articles: (Article & { blogger_name: string })[];
  common_points: string;
  divergent_points: string;
}
