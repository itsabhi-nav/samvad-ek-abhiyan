-- Keep minute-by-minute queue checks inexpensive as subscriber and story counts grow.
CREATE INDEX IF NOT EXISTS idx_newsletter_contacts_sync ON newsletter_contacts(synced, updated_at);
CREATE INDEX IF NOT EXISTS idx_newsletter_jobs_status_id ON newsletter_jobs(status, id);
CREATE INDEX IF NOT EXISTS idx_newsletter_jobs_status_started ON newsletter_jobs(status, started_at);
