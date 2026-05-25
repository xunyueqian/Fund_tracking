-- Enable RLS
ALTER TABLE bloggers ENABLE ROW LEVEL SECURITY;
ALTER TABLE positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE articles ENABLE ROW LEVEL SECURITY;

-- Bloggers policies
CREATE POLICY "Users can view own bloggers" ON bloggers
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own bloggers" ON bloggers
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own bloggers" ON bloggers
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own bloggers" ON bloggers
  FOR DELETE USING (auth.uid() = user_id);

-- Positions policies (via blogger ownership)
CREATE POLICY "Users can view positions of own bloggers" ON positions
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM bloggers WHERE bloggers.id = positions.blogger_id AND bloggers.user_id = auth.uid())
  );

CREATE POLICY "Users can insert positions for own bloggers" ON positions
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM bloggers WHERE bloggers.id = positions.blogger_id AND bloggers.user_id = auth.uid())
  );

CREATE POLICY "Users can update positions of own bloggers" ON positions
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM bloggers WHERE bloggers.id = positions.blogger_id AND bloggers.user_id = auth.uid())
  );

CREATE POLICY "Users can delete positions of own bloggers" ON positions
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM bloggers WHERE bloggers.id = positions.blogger_id AND bloggers.user_id = auth.uid())
  );

-- Articles policies (via blogger ownership)
CREATE POLICY "Users can view articles of own bloggers" ON articles
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM bloggers WHERE bloggers.id = articles.blogger_id AND bloggers.user_id = auth.uid())
  );

CREATE POLICY "Users can insert articles for own bloggers" ON articles
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM bloggers WHERE bloggers.id = articles.blogger_id AND bloggers.user_id = auth.uid())
  );

CREATE POLICY "Users can delete articles of own bloggers" ON articles
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM bloggers WHERE bloggers.id = articles.blogger_id AND bloggers.user_id = auth.uid())
  );
