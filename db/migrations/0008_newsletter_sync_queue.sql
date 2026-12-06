-- D1 remains the durable source of truth if queue messages expire or fail.
ALTER TABLE newsletter_contacts ADD COLUMN queued_until TEXT;
CREATE INDEX IF NOT EXISTS idx_newsletter_contacts_queue ON newsletter_contacts(synced, queued_until, updated_at);
DROP TRIGGER IF EXISTS newsletter_subscriber_update;
CREATE TRIGGER newsletter_subscriber_update AFTER UPDATE ON subscribers
WHEN NEW.consent = 1 BEGIN
  INSERT INTO newsletter_contacts(subscriber_id, synced, queued_until) VALUES(NEW.id, 0, NULL)
  ON CONFLICT(subscriber_id) DO UPDATE SET synced = 0, generation = generation + 1,
    queued_until = NULL, updated_at = datetime('now');
END;
