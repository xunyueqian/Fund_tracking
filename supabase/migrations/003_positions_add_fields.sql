-- Add primary_sector and sort_order to positions (safe, no data loss)
ALTER TABLE positions ADD COLUMN IF NOT EXISTS primary_sector TEXT;
ALTER TABLE positions ADD COLUMN IF NOT EXISTS sort_order INTEGER DEFAULT 0;

-- Populate sort_order with existing row order for backward compatibility
UPDATE positions SET sort_order = 0 WHERE sort_order IS NULL;
