-- Samvad – Ek Abhiyaan :: Cloudflare D1 (SQLite) schema
-- Bilingual {hi,en} fields are stored as JSON text. Structured fields as JSON text.
-- Every editable entity has: status (draft|published|archived), ord, timestamps, seo (JSON).

PRAGMA foreign_keys = ON;

---------- global ----------
CREATE TABLE IF NOT EXISTS site_settings (
  key   TEXT PRIMARY KEY,            -- e.g. 'site', 'content.hi', 'content.en', 'issueMeta', ...
  value TEXT NOT NULL                -- JSON
);

CREATE TABLE IF NOT EXISTS media (
  id          TEXT PRIMARY KEY,
  kind        TEXT NOT NULL,         -- 'image' | 'pdf' | 'doc'
  r2_key      TEXT NOT NULL,         -- object key in R2 bucket
  url         TEXT,                  -- public/cdn url if any
  filename    TEXT,
  mime        TEXT,
  bytes       INTEGER,
  width       INTEGER,
  height      INTEGER,
  alt         TEXT,                  -- JSON {hi,en}
  title       TEXT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

---------- stories ----------
CREATE TABLE IF NOT EXISTS story_categories (
  id       TEXT PRIMARY KEY,
  image    TEXT,
  position TEXT,
  name     TEXT NOT NULL,            -- JSON {hi,en}
  blurb    TEXT,                     -- JSON {hi,en}
  ord      INTEGER NOT NULL DEFAULT 0,
  status   TEXT NOT NULL DEFAULT 'published'
);

CREATE TABLE IF NOT EXISTS stories (
  id         TEXT PRIMARY KEY,
  slug       TEXT NOT NULL UNIQUE,
  status     TEXT NOT NULL DEFAULT 'published',   -- draft|published|archived
  date       TEXT,
  category   TEXT,                   -- -> story_categories.id
  author_id  TEXT,                   -- -> story_authors.id | 'aarti' | 'team'
  image      TEXT,
  gallery    TEXT DEFAULT '[]',      -- JSON [{src,caption:{hi,en}}]
  position   TEXT,
  read_mins  INTEGER,
  featured   INTEGER NOT NULL DEFAULT 0,
  ord        INTEGER NOT NULL DEFAULT 0,
  title      TEXT NOT NULL,          -- JSON {hi,en}
  excerpt    TEXT,                   -- JSON {hi,en}
  quote      TEXT,                   -- JSON {hi,en}
  body       TEXT,                   -- JSON {hi:[...],en:[...]}
  seo        TEXT,                   -- JSON per-page overrides
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_stories_status ON stories(status);
CREATE INDEX IF NOT EXISTS idx_stories_category ON stories(category);

-- story authors (separate from /about people)
CREATE TABLE IF NOT EXISTS story_authors (
  id     TEXT PRIMARY KEY,
  photo  TEXT,
  name   TEXT NOT NULL,              -- JSON {hi,en}
  role   TEXT,                       -- JSON {hi,en}
  text   TEXT,                       -- JSON {hi,en}
  ord    INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published'
);

---------- people / about ----------
CREATE TABLE IF NOT EXISTS people (
  id       TEXT PRIMARY KEY,
  slug     TEXT NOT NULL UNIQUE,
  photo    TEXT,
  position TEXT,
  name     TEXT NOT NULL,            -- JSON {hi,en}
  role     TEXT,                     -- JSON {hi,en}
  short    TEXT,                     -- JSON {hi,en}
  facts    TEXT,                     -- JSON [{l:{hi,en},v:{hi,en}}]
  blocks   TEXT,                     -- JSON [{kind,title,hi,en}...]
  ord      INTEGER NOT NULL DEFAULT 0,
  status   TEXT NOT NULL DEFAULT 'published',
  seo      TEXT
);

---------- initiatives ----------
CREATE TABLE IF NOT EXISTS initiative_categories (
  id     TEXT PRIMARY KEY,
  name   TEXT NOT NULL,              -- JSON {hi,en}
  blurb  TEXT,                       -- JSON {hi,en}
  ord    INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published'
);

CREATE TABLE IF NOT EXISTS initiatives (
  id         TEXT PRIMARY KEY,
  slug       TEXT NOT NULL UNIQUE,
  status     TEXT NOT NULL DEFAULT 'published',
  category   TEXT,                   -- -> initiative_categories.id
  year       INTEGER,
  image      TEXT,
  position   TEXT,
  title      TEXT NOT NULL,          -- JSON {hi,en}
  excerpt    TEXT,                   -- JSON {hi,en}
  body       TEXT,                   -- JSON {hi:[...],en:[...]}
  facts      TEXT,                   -- JSON [{l,v}]
  document   TEXT,                   -- JSON {hi:{label,href},en:{label,href}}
  gallery    TEXT,                   -- JSON [{src,caption:{hi,en}}]
  ord        INTEGER NOT NULL DEFAULT 0,
  seo        TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

---------- magazine issues ----------
CREATE TABLE IF NOT EXISTS issues (
  id      TEXT PRIMARY KEY,          -- e.g. '2015-q3'
  status  TEXT NOT NULL DEFAULT 'published',
  cover   TEXT,
  pdf     TEXT,                      -- R2 key or /issues/*.pdf
  title   TEXT NOT NULL,             -- JSON {hi,en}
  period  TEXT,                      -- JSON {hi,en}
  year    INTEGER,
  volume  INTEGER,
  number  INTEGER,
  pages   INTEGER,
  text    TEXT,                      -- JSON {hi,en}
  ord     INTEGER NOT NULL DEFAULT 0,
  seo     TEXT
);

---------- Pathshaala ----------
CREATE TABLE IF NOT EXISTS pathshaala_categories (
  id     TEXT PRIMARY KEY,
  name   TEXT NOT NULL,              -- JSON {hi,en}
  blurb  TEXT,                       -- JSON {hi,en}
  ord    INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published'
);

CREATE TABLE IF NOT EXISTS pathshaala_videos (
  id          TEXT PRIMARY KEY,
  status      TEXT NOT NULL DEFAULT 'published',
  category    TEXT,                  -- -> pathshaala_categories.id
  youtube_id  TEXT,
  ord         INTEGER NOT NULL DEFAULT 0,
  minutes     INTEGER,
  title       TEXT NOT NULL,         -- JSON {hi,en}
  description TEXT,                  -- JSON {hi,en}
  level       TEXT                   -- JSON {hi,en}
);

---------- submissions ----------
CREATE TABLE IF NOT EXISTS subscribers (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  email      TEXT NOT NULL,
  phone      TEXT NOT NULL,
  address    TEXT NOT NULL,
  consent    INTEGER NOT NULL DEFAULT 0,
  lang       TEXT,                   -- 'hi'|'en'
  source     TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(email)
);
CREATE INDEX IF NOT EXISTS idx_subscribers_email ON subscribers(email);

CREATE TABLE IF NOT EXISTS enquiries (
  id         TEXT PRIMARY KEY,
  type       TEXT NOT NULL DEFAULT 'contact',  -- contact|initiative|subscribe
  name       TEXT,
  email      TEXT,
  phone      TEXT,
  message    TEXT,
  initiative TEXT,
  lang       TEXT,
  source     TEXT,
  read       INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

---------- admin ----------
CREATE TABLE IF NOT EXISTS admins (               -- optional; v1 uses env password
  id         TEXT PRIMARY KEY,
  username   TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audit_log (
  id         TEXT PRIMARY KEY,
  admin      TEXT,
  action     TEXT NOT NULL,          -- create|update|delete|publish|...
  entity     TEXT NOT NULL,
  entity_id  TEXT,
  diff       TEXT,                   -- JSON
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

---------- auth rate limiting ----------
CREATE TABLE IF NOT EXISTS login_attempts (
  id         TEXT PRIMARY KEY,
  ip         TEXT,
  username   TEXT,
  success    INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_login_attempts_ip ON login_attempts(ip, created_at);
CREATE INDEX IF NOT EXISTS idx_login_attempts_user ON login_attempts(username, created_at);
