CREATE TABLE IF NOT EXISTS community_restaurants (
 id TEXT PRIMARY KEY,
 name TEXT NOT NULL,
 address TEXT NOT NULL,
 city TEXT NOT NULL CHECK(city IN ('la','ny')),
 cuisine TEXT NOT NULL CHECK(cuisine IN ('chinese','japanese','korean','southeast','dessert','asian')),
 lat REAL NOT NULL,
 lon REAL NOT NULL,
 submitter TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
 created_at INTEGER NOT NULL DEFAULT (unixepoch()),
 UNIQUE(city,name,address)
);
CREATE INDEX IF NOT EXISTS community_status ON community_restaurants(status);
CREATE INDEX IF NOT EXISTS community_submitter ON community_restaurants(submitter,created_at);
