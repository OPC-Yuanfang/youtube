// /pricing/ — the conventional pricing page, as the approved drawing has it:
// the h1 and one lede with the free tool's CTA right under them, then the
// plans section carrying the monthly/annual toggle above the three cards
// (Pro featured on 月付), the quota-difference table, the trust note and the
// billing FAQ (first entry open). Prices are the pricing contract's own
// numbers; the annual card's big figure is its folded monthly price with the
// billed yearly figure and the saving beside it. The site launches free
// first (lib/site-config.json freeFirstLaunch, publicSalesAllowed false), so
// there is no checkout control anywhere — the trust section says in the
// approved copy that buying opens when the paid channel goes live.
import { Section, inline } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { PlansBoard, type PlanFigure } from "./BillingToggle";
import { WeeklyResults } from "../site/WeeklyResults";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";

type CompareTable = { caption?: string; columns?: string[]; rows?: { cells: string[] }[]; lastCheckedAt?: string };
type FaqEntry = { question: string; answer: string };

// The big figure each card leads with, from the pricing contract. The annual
// card shows the folded monthly price with the billed yearly figure beside it.
const PLAN_FIGURES: Record<string, PlanFigure> = {
  免费: { amount: "$0", period: "长期免费" },
  Pro: { amount: "$5", period: "/月", flag: "最受欢迎" },
  "Pro（年付）": { amount: "$4.17", period: "/月 折合", flag: "按年 $50 计费 · 比月付省 17%" },
};

export default function PricingPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor((config as unknown as { language?: string }).language);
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
            {cta ? (
              <p className="yt-hero-cta">
                <a className="ss-primary" href={cta.href} data-cta="primary">{cta.label}</a>
              </p>
            ) : null}
          </div>
          {plans ? (
            <Section id="plans" title={plans.title} lead={plans.body}>
              <PlansBoard
                items={(plans.items ?? []).map((item) => ({ title: item.title, body: item.body }))}
                figures={PLAN_FIGURES}
                monthlyLabel={t.billingMonthly}
                annualLabel={t.billingAnnual}
                groupLabel={t.billingGroup}
              />
              {/* Trust beside the offer: the week's real result count, from the site's own counter. */}
              <WeeklyResults />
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
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
