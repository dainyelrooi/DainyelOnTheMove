-- Additive migration: existing contributions, images and service tables stay intact.
-- Same column order as submissions permits one paginated owner review inbox.
CREATE TABLE IF NOT EXISTS article_comments (
  id TEXT PRIMARY KEY CHECK (length(id)=35 AND substr(id,1,3)='cf-'),
  payload_hash TEXT NOT NULL CHECK (length(payload_hash)=64),
  kind TEXT NOT NULL DEFAULT 'comment' CHECK (kind='comment'),
  topic TEXT NOT NULL DEFAULT '' CHECK (topic=''),
  question TEXT NOT NULL CHECK (length(question) BETWEEN 1 AND 300),
  display_name TEXT NOT NULL CHECK (length(display_name) BETWEEN 2 AND 40),
  message TEXT NOT NULL CHECK (length(message) BETWEEN 10 AND 1000),
  parent_id TEXT NOT NULL CHECK (length(parent_id) BETWEEN 1 AND 80),
  publication_consent INTEGER NOT NULL CHECK (publication_consent=1),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','published','archived')),
  revision INTEGER NOT NULL DEFAULT 1 CHECK (revision>=1),
  answer TEXT NOT NULL DEFAULT '' CHECK (length(answer)<=3000),
  created_ms INTEGER NOT NULL CHECK (created_ms>0),
  updated_ms INTEGER NOT NULL CHECK (updated_ms>=created_ms),
  published_ms INTEGER,
  CHECK (status!='published' OR published_ms IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS article_comments_review ON article_comments(status,created_ms DESC,id DESC);
CREATE INDEX IF NOT EXISTS article_comments_parent ON article_comments(parent_id,status,created_ms DESC,id DESC);
CREATE TRIGGER IF NOT EXISTS article_comment_capacity_insert AFTER INSERT ON article_comments
WHEN NEW.status!='archived' BEGIN
  SELECT RAISE(ABORT,'INBOX_CAPACITY') WHERE (SELECT active FROM capacity WHERE id=1)>=2000;
  UPDATE capacity SET active=active+1 WHERE id=1;
END;
CREATE TRIGGER IF NOT EXISTS article_comment_capacity_update AFTER UPDATE OF status ON article_comments
WHEN (OLD.status='archived')!=(NEW.status='archived') BEGIN
  SELECT RAISE(ABORT,'INBOX_CAPACITY') WHERE OLD.status='archived' AND (SELECT active FROM capacity WHERE id=1)>=2000;
  UPDATE capacity SET active=active+CASE WHEN NEW.status='archived' THEN -1 ELSE 1 END WHERE id=1;
END;
CREATE TRIGGER IF NOT EXISTS article_comment_capacity_delete AFTER DELETE ON article_comments
WHEN OLD.status!='archived' BEGIN
  UPDATE capacity SET active=active-1 WHERE id=1;
END;
