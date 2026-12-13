// GET /api/_site/stats/weekly — the real last-7-day counts straight from the
// shipsite_events table. Powers the trust line beside the pricing offer: the
// number shown on the page is what visitors actually completed this week,
// never a made-up, rounded or all-time figure.
const WINDOW_DAYS = 7;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

export async function handleWeeklyStatsRequest(request, env) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return json({ ok: false, error: "method_not_allowed" }, 405);
  }
  const db = env?.DB;
  if (!db) return json({ ok: false, error: "storage_unavailable" }, 503);
  try {
    const cutoff = new Date(Date.now() - WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString();
    const { results } = await db
      .prepare(
        "SELECT name, COUNT(*) AS n FROM shipsite_events WHERE name IN ('task_complete','export') AND occurred_at >= ?1 GROUP BY name",
      )
      .bind(cutoff)
      .all();
    const counts = Object.fromEntries((results ?? []).map((row) => [row.name, row.n]));
    return json({
      ok: true,
      windowDays: WINDOW_DAYS,
      results: counts.task_complete ?? 0,
      downloads: counts.export ?? 0,
      asOf: new Date().toISOString(),
    });
  } catch {
    return json({ ok: false, error: "storage_error" }, 503);
  }
}
