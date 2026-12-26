// /hd/ — the "which tier is the HD original and how do I save it" question,
// answered with the same kit as /size/: the five-tier table is the page's
// protagonist (its checked date beside it), the step and quality sections get
// the rule cards, and every section hands the reader to the home tool, where
// the tier ladder is probed live. One header, footer, section kit.
import { Faq, Section, inline } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";

export default function HdPage({ route, content, config }: NativeRouteProps) {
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
            if (section.id === "hd-faq") {
              return (
                <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
                  <Faq
                    items={faq.map((entry) => ({ question: entry.question, answer: entry.answer }))}
                  />
                </Section>
              );
            }
            const table = section.table;
            return (
              <Section
                key={section.id}
                id={section.id}
                title={section.title}
                lead={section.body}
              >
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
