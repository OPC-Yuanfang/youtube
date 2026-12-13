// /pricing/ — the conventional pricing page: the plans side by side (免费 /
// Pro / Pro 年付), the differences in one table, the trust note and the
// billing FAQ, and one action back to the free tool. Prices are the pricing
// contract's own numbers; the annual card leads with its folded monthly
// price beside the billed yearly figure. The checkout itself opens after the
// site's paid launch (free-first: no buy or checkout control yet — see the
// trust section, which says so plainly).
import { Section, inline } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import type { NativeRouteProps } from "./registry";

type PlanItem = { title: string; body: string };
type CompareTable = { caption?: string; columns?: string[]; rows?: { cells: string[] }[]; lastCheckedAt?: string };
type FaqEntry = { question: string; answer: string };

// The big figure each card leads with, from the pricing contract. The annual
// card shows the folded monthly price with the billed yearly figure beside it.
const PLAN_FIGURES: Record<string, { amount: string; period: string; flag?: string; featured?: boolean }> = {
  免费: { amount: "$0", period: "长期免费" },
  Pro: { amount: "$5", period: "/月", flag: "最受欢迎", featured: true },
  "Pro（年付）": { amount: "$4.17", period: "/月", flag: "按年 $50 计费 · 比月付省 17%" },
};

function PriceCard({ item }: { item: PlanItem }) {
  const figure = PLAN_FIGURES[item.title];
  return (
    <article className={figure?.featured ? "plan-card featured" : "plan-card"}>
      <h3 className="plan-name">{item.title}</h3>
      {figure ? (
        <p className="plan-price">
          <span className="plan-amount">{figure.amount}</span>
          <span className="plan-period">{figure.period}</span>
        </p>
      ) : null}
      <p className="plan-body">{inline(item.body)}</p>
      {figure?.flag ? <p className="plan-flag">{figure.flag}</p> : null}
    </article>
  );
}

export default function PricingPage({ route, content, config }: NativeRouteProps) {
  const plans = content.sections.find((section) => section.id === "plans");
  const compare = content.sections.find((section) => section.id === "compare");
  const trust = content.sections.find((section) => section.id === "trust");
  const faq = (content as unknown as { faq?: FaqEntry[] }).faq ?? [];
  const cta = content.ctas.find((entry) => entry.primary) ?? content.ctas[0];
  const table = (compare as unknown as { table?: CompareTable } | undefined)?.table;
  return (
    <>
      <SiteHeader route={route} config={config} />
      <main id="main">
        <article>
          <div className="ss-container yt-page-head">
            <h1>{content.h1}</h1>
            {content.heroText ? <p className="yt-page-lede">{inline(content.heroText)}</p> : null}
          </div>
          {plans ? (
            <Section id="plans" title={plans.title} lead={plans.body}>
              <div className="plan-grid">
                {(plans.items ?? []).map((item) => (
                  <PriceCard key={item.title} item={{ title: item.title, body: item.body }} />
                ))}
              </div>
            </Section>
          ) : null}
          {compare && table ? (
            <Section id="compare" title={compare.title} lead={compare.body}>
              <div className="ss-scroll">
                <table className="yt-table">
                  {table.caption ? <caption>{table.caption}</caption> : null}
                  <thead>
                    <tr>
                      {(table.columns ?? []).map((column) => (
                        <th key={column} scope="col">{column}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(table.rows ?? []).map((row) => (
                      <tr key={row.cells.join("|")}>
                        {row.cells.map((cell, index) => (
                          <td key={index} className={index > 0 ? "yt-mono" : undefined}>{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {table.lastCheckedAt ? (
                <p className="yt-checked">
                  额度核对于 <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>
                </p>
              ) : null}
            </Section>
          ) : null}
          {trust ? <Section id="trust" title={trust.title} lead={trust.body} /> : null}
          {faq.length ? (
            <Section id="faq" title="计费、取消与退款">
              {/* As drawn: the first entry stands open. */}
              <div className="ss-faq">
                {faq.map((entry, index) => (
                  <details key={entry.question} open={index === 0 ? true : undefined}>
                    <summary>{entry.question}</summary>
                    <div>{inline(entry.answer)}</div>
                  </details>
                ))}
              </div>
            </Section>
          ) : null}
          {cta ? (
            <Section id="start">
              <p className="yt-backline">
                <a className="ss-primary" href={cta.href}>{cta.label}</a>
              </p>
            </Section>
          ) : null}
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
