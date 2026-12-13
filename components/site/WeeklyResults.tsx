// The trust line beside the pricing offer: the real last-7-day results count,
// fetched from the site's own /api/_site/stats/weekly (which reads the
// anonymous events table). The site never invents a number: when the week has
// no results yet (or the counter is unreachable) it says so plainly instead
// of showing a 0 dressed up as social proof.
"use client";
import { useEffect, useState } from "react";

type WeeklyStats = { ok: boolean; results?: number; downloads?: number };

export function WeeklyResults() {
  const [stats, setStats] = useState<WeeklyStats | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/_site/stats/weekly", { headers: { accept: "application/json" } })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: WeeklyStats | null) => {
        if (alive && data && data.ok) setStats(data);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const results = stats?.results ?? 0;
  const downloads = stats?.downloads ?? 0;
  return (
    <p className="yt-weekly-stats" data-weekly="real">
      {stats && results > 0 ? (
        <>
          近 7 天真实完成 <strong>{results}</strong> 次封面提取
          {downloads > 0 ? (
            <>
              、保存 <strong>{downloads}</strong> 张原图
            </>
          ) : null}
          （匿名计数，不记链接、不用 Cookie）。
        </>
      ) : (
        <>
          真实使用匿名计数中：所有提取都在你的浏览器内完成，服务器只记次数，不存链接；计数随本周真实使用更新。
        </>
      )}
    </p>
  );
}
