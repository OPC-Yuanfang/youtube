"use client";
// The pricing page's plan board: the monthly/annual billing toggle (default
// 月付, as the approved drawing has it) above the three plan cards. Both
// billing sets are always in the HTML — the toggle only moves which Pro card
// carries the accent border, so the drawn first screen (three cards, prices
// comparable at a glance) holds at either position. The board receives its
// data and every word as plain props from the server page.
import { inline } from "../Layout";
import { useState } from "react";

export type PlanFigure = { amount: string; period: string; flag?: string };
type PlanItem = { title: string; body: string };

export function PlansBoard({
  items,
  figures,
  monthlyLabel,
  annualLabel,
  groupLabel,
}: {
  items: PlanItem[];
  figures: Record<string, PlanFigure>;
  monthlyLabel: string;
  annualLabel: string;
  groupLabel: string;
}) {
  const [annual, setAnnual] = useState(false);
  return (
    <div className="plan-board">
      <div className="billing-toggle" role="group" aria-label={groupLabel}>
        <button type="button" aria-pressed={!annual} onClick={() => setAnnual(false)}>
          {monthlyLabel}
        </button>
        <button type="button" aria-pressed={annual} onClick={() => setAnnual(true)}>
          {annualLabel}
        </button>
      </div>
      <div className="plan-grid" data-billing={annual ? "annual" : "monthly"}>
        {items.map((item) => {
          const figure = figures[item.title];
          const featured = item.title === (annual ? "Pro（年付）" : "Pro");
          return (
            <article key={item.title} className={featured ? "plan-card featured" : "plan-card"}>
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
        })}
      </div>
    </div>
  );
}
