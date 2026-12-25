CREATE TABLE IF NOT EXISTS daily (
  day_vn TEXT PRIMARY KEY,
  visitors INTEGER NOT NULL DEFAULT 0,
  played INTEGER NOT NULL DEFAULT 0,
  demo_played INTEGER NOT NULL DEFAULT 0,
  username_submitted INTEGER NOT NULL DEFAULT 0,
  profile_loaded INTEGER NOT NULL DEFAULT 0,
  profile_played INTEGER NOT NULL DEFAULT 0,
  pgn_played INTEGER NOT NULL DEFAULT 0,
  mirror_played INTEGER NOT NULL DEFAULT 0,
  counter_played INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY,
  received_vn TEXT NOT NULL DEFAULT (datetime('now', '+7 hours')),
  category TEXT NOT NULL,
  message TEXT NOT NULL CHECK(length(message) BETWEEN 1 AND 800)
);
CREATE VIEW IF NOT EXISTS overview AS
SELECT *, round(100.0 * played / nullif(visitors,0), 1) AS play_pct
FROM daily ORDER BY day_vn DESC;
