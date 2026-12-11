-- Correction of 0002: the contract (owner-accounts.md, measurement) names the table
-- shipsite_events — id TEXT ("evt_" + 16 lowercase hex, the payment webhook's rows use
-- "evs_"), occurred_at the Worker's ISO time, sid the visit id (empty in aggregate mode).
-- Drops the misnamed site_events table from the databases that already have it.
DROP TABLE IF EXISTS site_events;
DROP INDEX IF EXISTS idx_site_events_name_received;
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL DEFAULT '/',
  props TEXT,
  occurred_at TEXT NOT NULL,
  sid TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_shipsite_events_occurred ON shipsite_events (occurred_at);
