// /size/ — the long-tail question "how big is a YouTube thumbnail, really?"
// answered in the site's own words: the five-tier table is the page's
// protagonist (filled rows, mono digits, its checked date beside it), the two
// rule cards sit beside it, the safe-area notes get the five-frame ladder
// drawn from the table's real sizes, and the page ends handing back to the
// home tool. Same family as /contact/: one header, footer, section kit.
import { Faq, Section, inline } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";

type SizeTable = {
  caption?: string;
  columns?: string[];
  rows?: { cells: string[] }[];
  lastCheckedAt?: string;
};

// Five frames drawn from the table's real pixels (16:9 and 4:3 as the tiers
// really are), bottoms aligned; the dashed inset on the largest frame is the
// ~80% text safe area the safe-area section describes.
function TierLadder({ alt }: { alt: string }) {
  const frames = [
    { key: "maxresdefault", w: 160, h: 90, safe: true },
    { key: "sddefault", w: 120, h: 90 },
    { key: "hqdefault", w: 90, h: 67.5 },
    { key: "mqdefault", w: 80, h: 45 },
    { key: "default", w: 30, h: 22.5 },
  ];
  let x = 8;
  return (
    <svg viewBox="0 0 548 108" role="img" aria-label={alt}>
      {frames.map((frame) => {
        const y = 96 - frame.h;
        const node = (
          <g key={frame.key}>
            <rect
              x={x}
              y={y}
              width={frame.w}
              height={frame.h}
              rx={4}
              fill={frame.safe ? "var(--surface-alt)" : "var(--surface)"}
              stroke="var(--line)"
              strokeWidth={1.5}
            />
            {frame.safe ? (
              <rect
                x={x + frame.w * 0.1}
                y={y + frame.h * 0.1}
                width={frame.w * 0.8}
                height={frame.h * 0.8}
                rx={3}
                fill="none"
                stroke="var(--accent)"
                strokeWidth={1.5}
                strokeDasharray="4 4"
              />
            ) : null}
          </g>
        );
        x += frame.w + 12;
        return node;
      })}
    </svg>
  );
}

export default function SizePage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor((config as unknown as { language?: string }).language);
  const faq = content.faq ?? [];
  const cta = content.ctas.find((entry) => entry.href === "/");
  return (
    <>
      <SiteHeader route={route} config={config} />
      <main id="main">
        <article>
          <div className="ss-container yt-page-head">
            <h1>{content.h1}</h1>
            {content.heroText ? <p className="yt-page-lede">{inline(content.heroText)}</p> : null}
          </div>
          {content.sections.map((section) => {
            if (section.id === "faq") {
              return (
                <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
                  <Faq
                    items={faq.map((entry) => ({ question: entry.question, answer: entry.answer }))}
                  />
                </Section>
              );
            }
            const table = (section as { table?: SizeTable }).table;
            return (
              <Section
                key={section.id}
                id={section.id}
                title={section.title}
                lead={section.body}
              >
                {section.id === "safe-area" ? (
                  <figure className="yt-ladder">
                    <TierLadder alt={t.ladderAlt} />
                    <figcaption>{t.ladderCaption}</figcaption>
                  </figure>
                ) : null}
                {section.id === "safe-area" ? (
                  <figure className="yt-safe-figure">
                    <img
                      src="/images/size-safe-area.png"
                      alt={t.safeAreaAlt}
                      width={1200}
                      height={675}
                      loading="lazy"
                    />
                    <figcaption>{t.safeAreaCaption}</figcaption>
                  </figure>
                ) : null}
                {table?.rows?.length ? (
                  <figure className="yt-table-figure">
                    <div className="ss-scroll">
                      <table className="yt-table">
                        {table.caption ? <caption>{table.caption}</caption> : null}
                        <thead>
                          <tr>
                            {(table.columns ?? []).map((column) => (
                              <th key={column} scope="col">
                                {column}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {table.rows.map((row) => (
                            <tr key={row.cells.join("|")}>
                              {row.cells.map((cell, index) => (
                                <td
                                  key={index}
                                  data-label={(table.columns ?? [])[index]}
                                  className={index <= 2 ? "yt-mono" : undefined}
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {table.lastCheckedAt ? (
                      <figcaption className="yt-checked">
                        {t.tableChecked}
                        ：
                        <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>
                      </figcaption>
                    ) : null}
                  </figure>
                ) : null}
                {section.items?.length ? (
                  <ul className="yt-rule-cards">
                    {section.items.map((item) => (
                      <li key={item.title}>
                        <strong>{item.title}</strong>
                        <p>{inline(item.body)}</p>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </Section>
            );
          })}
          {cta ? (
            <div className="ss-container yt-backline-wrap">
              <p className="yt-backline">
                <a className="ss-primary" href={cta.href}>
                  {cta.label}
                </a>
              </p>
              {/* The copyright guide answers this page's next question (may I use what was saved) and the mobile-save guide the device question; the links carry the routes' own nav labels, not new copy. */}
              <p className="yt-backline">
                {t.relatedReading}{" "}
                <a href="/copyright/">
                  {config.routes.find((route) => route.path === "/copyright/")?.navLabel}
                </a>
                {" · "}
                <a href="/unlisted/">
                  {config.routes.find((route) => route.path === "/unlisted/")?.title}
                </a>
                {" · "}
                <a href="/mobile-save/">
                  {config.routes.find((route) => route.path === "/mobile-save/")?.navLabel}
                </a>
              </p>
            </div>
          ) : null}
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
