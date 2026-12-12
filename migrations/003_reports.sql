CREATE TABLE IF NOT EXISTS restaurant_reports (
 restaurant TEXT NOT NULL,
 reporter TEXT NOT NULL,
 created_at INTEGER NOT NULL DEFAULT (unixepoch()),
 PRIMARY KEY(restaurant,reporter)
);
