-- 001_create_contact_messages — the contact form's table (backend-contract.md).
CREATE TABLE IF NOT EXISTS shipsite_contact_messages (id TEXT PRIMARY KEY, name TEXT, email TEXT, message TEXT NOT NULL, ip_hash TEXT, created_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_contact_created ON shipsite_contact_messages (created_at);
