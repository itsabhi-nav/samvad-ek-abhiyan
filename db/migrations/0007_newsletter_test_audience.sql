-- Optional audience override is used only for isolated admin test broadcasts.
ALTER TABLE newsletter_jobs ADD COLUMN audience_segment TEXT;
