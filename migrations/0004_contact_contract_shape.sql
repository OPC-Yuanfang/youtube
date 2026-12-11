-- shipsite_contact_messages must match the Studio inbox contract
-- (.shipsite/plan/owner-accounts.md): (id TEXT PRIMARY KEY, path TEXT,
-- payload TEXT, created_at TEXT) with id = "msg_" + 16 lowercase hex and
-- payload = JSON {name, email, message}. The old table kept flat columns
-- (id UUID, name, email, message, ip_hash), which the inbox reader cannot
-- read — QA's message landed but the inbox saw "no row". Rebuild in place,
-- keeping every existing message, and move the rate-limit metadata into its
-- own table so the contract table carries no extra columns.

CREATE TABLE shipsite_contact_messages_new (
  id TEXT PRIMARY KEY,
  path TEXT,
  payload TEXT,
  created_at TEXT NOT NULL
);

INSERT INTO shipsite_contact_messages_new (id, path, payload, created_at)
SELECT
  'msg_' || lower(hex(randomblob(8))),
  '',
  json_object('name', COALESCE(name, ''), 'email', COALESCE(email, ''), 'message', COALESCE(message, '')),
  created_at
FROM shipsite_contact_messages;

DROP TABLE shipsite_contact_messages;
ALTER TABLE shipsite_contact_messages_new RENAME TO shipsite_contact_messages;

CREATE TABLE IF NOT EXISTS shipsite_contact_rate_limits (
  ip_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_contact_rate_limits_ip ON shipsite_contact_rate_limits (ip_hash, created_at);
