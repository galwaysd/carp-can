-- Existing contributions remain valid; no historical IP identity is invented.
ALTER TABLE votes ADD COLUMN ip_hash TEXT;
ALTER TABLE restaurant_reports ADD COLUMN ip_hash TEXT;
ALTER TABLE community_restaurants ADD COLUMN ip_hash TEXT;
CREATE INDEX IF NOT EXISTS votes_restaurant_ip ON votes(restaurant,ip_hash,tag);
CREATE INDEX IF NOT EXISTS reports_recent_ip ON restaurant_reports(restaurant,created_at,ip_hash);
CREATE INDEX IF NOT EXISTS community_ip_created ON community_restaurants(ip_hash,created_at);
CREATE INDEX IF NOT EXISTS community_pending_created ON community_restaurants(status,created_at);
CREATE INDEX IF NOT EXISTS limits_bucket ON write_limits(bucket);
