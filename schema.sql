CREATE TABLE IF NOT EXISTS votes (
  restaurant TEXT NOT NULL,
  browser TEXT NOT NULL,
  tag TEXT NOT NULL CHECK(tag IN ('安静','热闹','独食','聚餐','约会','不用等','要排队')),
  PRIMARY KEY (restaurant,browser,tag)
);
CREATE INDEX IF NOT EXISTS votes_browser ON votes(browser);
