-- Bloggers table
CREATE TABLE bloggers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  bio TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Positions table
CREATE TABLE positions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blogger_id UUID NOT NULL REFERENCES bloggers(id) ON DELETE CASCADE,
  fund_code TEXT NOT NULL,
  fund_name TEXT NOT NULL,
  sector TEXT,
  amount NUMERIC(12,2) DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Articles table
CREATE TABLE articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blogger_id UUID NOT NULL REFERENCES bloggers(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  raw_text TEXT,
  ocr_text TEXT,
  summary TEXT,
  viewpoint TEXT,
  operation TEXT,
  published_at DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX idx_bloggers_user_id ON bloggers(user_id);
CREATE INDEX idx_positions_blogger_id ON positions(blogger_id);
CREATE INDEX idx_articles_blogger_id ON articles(blogger_id);
CREATE INDEX idx_articles_published_at ON articles(published_at);
