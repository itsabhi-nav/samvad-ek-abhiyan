-- Optional extra photos; existing story cover photos remain unchanged.
ALTER TABLE stories ADD COLUMN gallery TEXT DEFAULT '[]';
