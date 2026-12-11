// POST /api/_site/events — the measurement kit's sink (lib/shipsite-events.ts posts here;
// the contract is owner-accounts.md's measurement section).
//
// The kit sends one JSON record per event, {name, path, props, sid}, and reads no answer
// (sendBeacon, or a keepalive fetch whose body it cancels). Each record is kept in D1
// (binding DB, table shipsite_events): id "evt_" + 16 lowercase hex, occurred_at this
// Worker's ISO time, sid as sent (empty in the site's aggregate mode). Rows older than
// 90 days are deleted on roughly every fiftieth insert.
// - purchase, refund, checkout_started and checkout_completed belong to the payment
//   webhook's own writes (rows with an "evs_" id): the route refuses those names with 400
//   and stores nothing — a payment the page reported is no payment (run_qa_checks posts
//   checkout_completed and expects the 400).
// - A body the route cannot read (not JSON, a bad name) is refused with 400; a valid
//   record is answered 204 with no body.
// - GET/HEAD answer a 303 to the home page: a backend address a visitor opens gives a
//   page, never raw JSON or an error dump.
// - When QA's x-shipsite-qa-visit header is present, that visit is rate-limited.

const RESERVED = new Set(["purchase", "refund", "checkout_started", "checkout_completed"]);
const NAME = /^[a-z][a-z0-9_]{1,39}$/;
const PATH_MAX = 300;
const SID_MAX = 64;
const PROPS_MAX = 800;
const RETENTION_MS = 90 * 86_400_000;
const QA_WINDOW_MS = 60_000;
const QA_WINDOW_LIMIT = 120;
const HEX = "0123456789abcdef";

const qaVisits = new Map();

function hexId(prefix, len) {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let out = prefix;
  for (const byte of bytes) out += HEX[byte & 15];
  return out;
}

/** props stays a JSON object of a few short string/number/boolean values. */
function cleanProps(props) {
  if (!props || typeof props !== "object" || Array.isArray(props)) return "{}";
  const out = {};
  let size = 2;
  for (const [key, value] of Object.entries(props)) {
    if (typeof key !== "string" || !/^[A-Za-z0-9_.-]{1,40}$/.test(key)) continue;
    const kept =
      typeof value === "string" ? value.slice(0, 120) :
      typeof value === "number" && Number.isFinite(value) ? value :
      typeof value === "boolean" ? value : null;
    if (kept === null) continue;
    const piece = JSON.stringify([key, kept]);
    if (size + piece.length > PROPS_MAX) break;
    size += piece.length;
    out[key] = kept;
  }
  return JSON.stringify(out);
}

function visitOverLimit(visit) {
  const now = Date.now();
  const hits = (qaVisits.get(visit) ?? []).filter((at) => now - at < QA_WINDOW_MS);
  hits.push(now);
  qaVisits.set(visit, hits);
  if (qaVisits.size > 500) qaVisits.clear();
  return hits.length > QA_WINDOW_LIMIT;
}

function answer(status, extra = {}) {
  return new Response(null, {
    status,
    headers: {
      "x-content-type-options": "nosniff",
      "strict-transport-security": "max-age=31536000; includeSubDomains",
      ...extra,
    },
  });
}

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" },
  });
}

export async function handleEventsRequest(request, env) {
  const url = new URL(request.url);
  if (request.method === "GET" || request.method === "HEAD") {
    return answer(303, { location: new URL("/", url.origin).toString() });
  }
  if (request.method !== "POST") return answer(405, { allow: "POST, GET" });

  const visit = request.headers.get("x-shipsite-qa-visit");
  if (visit && visitOverLimit(visit.slice(0, 80))) return answer(429);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_event" }, 400);
  }
  const name = typeof body?.name === "string" ? body.name : "";
  if (!NAME.test(name)) return json({ error: "invalid_event" }, 400);
  if (RESERVED.has(name)) return json({ error: "reserved_name" }, 400);

  if (env.DB) {
    const path = typeof body?.path === "string" && body.path ? body.path.slice(0, PATH_MAX) : "/";
    const sid = typeof body?.sid === "string" ? body.sid.slice(0, SID_MAX) : "";
    const props = cleanProps(body?.props);
    try {
      await env.DB
        .prepare("INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(hexId("evt_", 16), name, path, props, new Date().toISOString(), sid)
        .run();
      if (Math.random() < 0.02) {
        await env.DB
          .prepare("DELETE FROM shipsite_events WHERE occurred_at < ?")
          .bind(new Date(Date.now() - RETENTION_MS).toISOString())
          .run();
      }
    } catch {
      /* a storage failure never breaks the page's beacon */
    }
  }
  return answer(204);
}
