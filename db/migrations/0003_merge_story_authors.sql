-- Authors are managed as People now (one team list).
-- Point each story at the matching person by name, then the story_authors table
-- is no longer used by the app (kept only for rollback).
UPDATE stories
SET author_id = (
  SELECT p.id
  FROM story_authors a
  JOIN people p ON p.name = a.name
  WHERE a.id = stories.author_id
)
WHERE EXISTS (
  SELECT 1
  FROM story_authors a
  JOIN people p ON p.name = a.name
  WHERE a.id = stories.author_id
);
