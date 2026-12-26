PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS posts (
 id TEXT PRIMARY KEY, author TEXT NOT NULL, cat TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL,
 poll TEXT, sensitive INTEGER NOT NULL DEFAULT 0 CHECK(sensitive IN (0,1)), status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected','removed')),
 created INTEGER NOT NULL, updated INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS posts_status_date ON posts(status,created DESC);
CREATE INDEX IF NOT EXISTS posts_author_date ON posts(author,created DESC);
CREATE TABLE IF NOT EXISTS media (
 id TEXT PRIMARY KEY, post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE, position INTEGER NOT NULL, bytes INTEGER NOT NULL,
 UNIQUE(post_id,position)
);
CREATE TABLE IF NOT EXISTS comments (
 id TEXT PRIMARY KEY, post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE, author TEXT NOT NULL, text TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')), created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS comments_post_status_date ON comments(post_id,status,created DESC);
CREATE INDEX IF NOT EXISTS comments_author_date ON comments(author,created DESC);
CREATE TABLE IF NOT EXISTS reactions (post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE, author TEXT NOT NULL, PRIMARY KEY(post_id,author));
CREATE TABLE IF NOT EXISTS bookmarks (post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE, author TEXT NOT NULL, PRIMARY KEY(post_id,author));
CREATE INDEX IF NOT EXISTS bookmarks_author ON bookmarks(author);
CREATE TABLE IF NOT EXISTS votes (post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE, author TEXT NOT NULL, choice INTEGER NOT NULL CHECK(choice BETWEEN 0 AND 2), PRIMARY KEY(post_id,author));
CREATE TABLE IF NOT EXISTS reports (
 id TEXT PRIMARY KEY, post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE, author TEXT NOT NULL,
 reason TEXT NOT NULL, detail TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','closed')), created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS reports_status_date ON reports(status,created DESC);
CREATE INDEX IF NOT EXISTS reports_author_date ON reports(author,created DESC);
CREATE UNIQUE INDEX IF NOT EXISTS report_once_open ON reports(post_id,author) WHERE status='pending';
CREATE TABLE IF NOT EXISTS limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS limits_expires ON limits(expires);
