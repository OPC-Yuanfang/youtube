-- Site event log for POST /api/_site/events (lib/shipsite-events.ts posts here).
-- One row per reported event: name, page path, small props JSON. No visitor
-- identifier and no IP is stored; sid is empty in the site's aggregate mode.
CREATE TABLE IF NOT EXISTS site_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  path TEXT NOT NULL DEFAULT '/',
  props TEXT,
  sid TEXT,
  received_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_site_events_name_received ON site_events (name, received_at);
