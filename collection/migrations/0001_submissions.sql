CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('contact', 'news')),
  status TEXT NOT NULL CHECK (status IN ('pending', 'archived', 'published')),
  data TEXT NOT NULL,
  photos TEXT NOT NULL,
  cover INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  published TEXT,
  version INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS submissions_recent ON submissions (kind, status, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS published_news ON submissions (id) WHERE published IS NOT NULL;
CREATE TABLE IF NOT EXISTS collection_limits (
  key TEXT PRIMARY KEY,
  hits INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS collection_limits_expiry ON collection_limits (expires);
