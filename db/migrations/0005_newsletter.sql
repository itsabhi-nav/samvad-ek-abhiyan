-- Publication and subscriber outboxes. Sending remains disabled until explicitly enabled.
CREATE TABLE IF NOT EXISTS newsletter_contacts (
  subscriber_id TEXT PRIMARY KEY,
  synced INTEGER NOT NULL DEFAULT 0,
  generation INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS newsletter_jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entity TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  broadcast_id TEXT,
  last_error TEXT,
  started_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(entity, entity_id)
);
CREATE TRIGGER IF NOT EXISTS newsletter_subscriber_insert AFTER INSERT ON subscribers
WHEN NEW.consent = 1 BEGIN
  INSERT INTO newsletter_contacts(subscriber_id, synced) VALUES(NEW.id, 0)
  ON CONFLICT(subscriber_id) DO UPDATE SET synced = 0, generation = generation + 1, updated_at = datetime('now');
END;
CREATE TRIGGER IF NOT EXISTS newsletter_subscriber_update AFTER UPDATE ON subscribers
WHEN NEW.consent = 1 BEGIN
  INSERT INTO newsletter_contacts(subscriber_id, synced) VALUES(NEW.id, 0)
  ON CONFLICT(subscriber_id) DO UPDATE SET synced = 0, generation = generation + 1, updated_at = datetime('now');
END;
INSERT OR IGNORE INTO newsletter_contacts(subscriber_id) SELECT id FROM subscribers WHERE consent = 1;

CREATE TRIGGER IF NOT EXISTS newsletter_stories_insert AFTER INSERT ON stories
WHEN NEW.status = 'published' AND EXISTS (SELECT 1 FROM site_settings WHERE key = 'newsletterEnabled' AND value = 'true') BEGIN
  INSERT OR IGNORE INTO newsletter_jobs(entity, entity_id, title, slug) VALUES ('stories', NEW.id, NEW.title, NEW.slug);
END;

CREATE TRIGGER IF NOT EXISTS newsletter_stories_update AFTER UPDATE ON stories
WHEN NEW.status = 'published' AND OLD.status != 'published' AND EXISTS (SELECT 1 FROM site_settings WHERE key = 'newsletterEnabled' AND value = 'true') BEGIN
  INSERT OR IGNORE INTO newsletter_jobs(entity, entity_id, title, slug) VALUES ('stories', NEW.id, NEW.title, NEW.slug);
END;

CREATE TRIGGER IF NOT EXISTS newsletter_initiatives_insert AFTER INSERT ON initiatives
WHEN NEW.status = 'published' AND EXISTS (SELECT 1 FROM site_settings WHERE key = 'newsletterEnabled' AND value = 'true') BEGIN
  INSERT OR IGNORE INTO newsletter_jobs(entity, entity_id, title, slug) VALUES ('initiatives', NEW.id, NEW.title, NEW.slug);
END;

CREATE TRIGGER IF NOT EXISTS newsletter_initiatives_update AFTER UPDATE ON initiatives
WHEN NEW.status = 'published' AND OLD.status != 'published' AND EXISTS (SELECT 1 FROM site_settings WHERE key = 'newsletterEnabled' AND value = 'true') BEGIN
  INSERT OR IGNORE INTO newsletter_jobs(entity, entity_id, title, slug) VALUES ('initiatives', NEW.id, NEW.title, NEW.slug);
END;

CREATE TRIGGER IF NOT EXISTS newsletter_issues_insert AFTER INSERT ON issues
WHEN NEW.status = 'published' AND EXISTS (SELECT 1 FROM site_settings WHERE key = 'newsletterEnabled' AND value = 'true') BEGIN
  INSERT OR IGNORE INTO newsletter_jobs(entity, entity_id, title, slug) VALUES ('issues', NEW.id, NEW.title, NEW.id);
END;

CREATE TRIGGER IF NOT EXISTS newsletter_issues_update AFTER UPDATE ON issues
WHEN NEW.status = 'published' AND OLD.status != 'published' AND EXISTS (SELECT 1 FROM site_settings WHERE key = 'newsletterEnabled' AND value = 'true') BEGIN
  INSERT OR IGNORE INTO newsletter_jobs(entity, entity_id, title, slug) VALUES ('issues', NEW.id, NEW.title, NEW.id);
END;

CREATE TRIGGER IF NOT EXISTS newsletter_pathshaala_videos_insert AFTER INSERT ON pathshaala_videos
WHEN NEW.status = 'published' AND EXISTS (SELECT 1 FROM site_settings WHERE key = 'newsletterEnabled' AND value = 'true') BEGIN
  INSERT OR IGNORE INTO newsletter_jobs(entity, entity_id, title, slug) VALUES ('pathshaala_videos', NEW.id, NEW.title, NEW.id);
END;

CREATE TRIGGER IF NOT EXISTS newsletter_pathshaala_videos_update AFTER UPDATE ON pathshaala_videos
WHEN NEW.status = 'published' AND OLD.status != 'published' AND EXISTS (SELECT 1 FROM site_settings WHERE key = 'newsletterEnabled' AND value = 'true') BEGIN
  INSERT OR IGNORE INTO newsletter_jobs(entity, entity_id, title, slug) VALUES ('pathshaala_videos', NEW.id, NEW.title, NEW.id);
END;
