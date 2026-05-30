CREATE TABLE IF NOT EXISTS comparisons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE,
  blogger_ids TEXT[] NOT NULL DEFAULT '{}',
  blogger_names TEXT NOT NULL DEFAULT '',
  common_points TEXT,
  divergent_points TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE comparisons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own comparisons" ON comparisons FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own comparisons" ON comparisons FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own comparisons" ON comparisons FOR DELETE USING (auth.uid() = user_id);
