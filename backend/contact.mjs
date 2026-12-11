// POST /api/_site/contact — the contact form's only backend (plan: backend-contract.md).
//
// - POST with {name?, email, message}: stores the message in D1 (binding DB,
//   table shipsite_contact_messages) and answers {"ok":true}.
// - Invalid/missing fields answer 400 {"error":"invalid_input"}; a fourth
//   message from one IP inside ten minutes answers 429 {"error":"rate_limited"}.
// - GET/HEAD answer a 303 to /contact/ so a visitor who opens the endpoint
//   lands on a page, never on raw JSON or an error dump.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const WINDOW_MS = 10 * 60 * 1000;
const WINDOW_LIMIT = 3;

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

async function ipHash(ip) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`contact:${ip}`));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function handleContactRequest(request, env) {
  const url = new URL(request.url);
  if (request.method === "GET" || request.method === "HEAD") {
    return Response.redirect(new URL("/contact/", url.origin).toString(), 303);
  }
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!env.DB) return json({ error: "storage_unavailable" }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_input" }, 400);
  }
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (name.length > 200 || !email || email.length > 200 || !EMAIL_RE.test(email) || !message || message.length > 4000) {
    return json({ error: "invalid_input" }, 400);
  }

  const hashed = await ipHash(request.headers.get("cf-connecting-ip") ?? "unknown");
  const since = new Date(Date.now() - WINDOW_MS).toISOString();
  try {
    const recent = await env.DB
      .prepare("SELECT COUNT(*) AS n FROM shipsite_contact_messages WHERE ip_hash = ? AND created_at > ?")
      .bind(hashed, since)
      .first();
    if ((recent?.n ?? 0) >= WINDOW_LIMIT) return json({ error: "rate_limited" }, 429);
    await env.DB
      .prepare("INSERT INTO shipsite_contact_messages (id, name, email, message, ip_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(crypto.randomUUID(), name || null, email, message, hashed, new Date().toISOString())
      .run();
  } catch (error) {
    console.warn(`contact-store-failed: ${error?.message ?? error}`);
    return json({ error: "storage_unavailable" }, 503);
  }
  return json({ ok: true });
}
