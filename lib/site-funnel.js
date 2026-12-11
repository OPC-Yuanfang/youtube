// lib/site-funnel.js — interim stand-in for the platform's lib/shipsite-funnel.js, which is
// missing from this scaffold (hand_off filed, turns 3 and 5). next.config.ts routes the import
// here ONLY while the platform's file does not exist; the moment it lands, the alias is not
// applied and the platform's delegate wins untouched. Contract, from lib/shipsite-funnel.d.ts
// and the marks components/Paywall.tsx writes (cardMarks/ctaMarks):
//   - paywall_shown from [data-shipsite-paywall] (moment, offer, variant, experiment);
//   - cta_click from clicks on [data-shipsite-cta] (moment, offer, product, variant);
//   - the first install on a page wins (a second install is a no-op).
const TAG = /^[a-z0-9][a-z0-9_.-]{0,39}$/i;
const seen = new WeakSet();

const propsOf = (el) => {
  const props = {};
  const val = (name) => {
    const v = el.getAttribute(name);
    return v && TAG.test(v) ? v : null;
  };
  const moment = val("data-shipsite-moment");
  const offer = val("data-shipsite-offer");
  const variant = val("data-shipsite-variant") || val("data-variant");
  const experiment = val("data-experiment");
  const product = val("data-product");
  if (moment) props.moment = moment;
  if (offer) props.offer = offer;
  if (variant) props.variant = variant;
  if (experiment) props.experiment = experiment;
  if (product) props.product = product;
  return props;
};

export function installShipsiteFunnel(track) {
  if (typeof window === "undefined") return null;
  if (window.__shipsiteFunnel) return null; // first install on a page wins
  window.__shipsiteFunnel = true;
  const report = (name, el) => {
    try {
      track(name, propsOf(el));
    } catch {
      /* the page keeps working */
    }
  };
  const scan = (root) => {
    root.querySelectorAll?.("[data-shipsite-paywall]").forEach((el) => {
      if (seen.has(el)) return;
      seen.add(el);
      report("paywall_shown", el);
    });
  };
  scan(document);
  new MutationObserver((changes) => {
    for (const change of changes) {
      change.addedNodes?.forEach((node) => {
        if (!(node instanceof Element)) return;
        if (node.matches?.("[data-shipsite-paywall]") && !seen.has(node)) {
          seen.add(node);
          report("paywall_shown", node);
        }
        scan(node);
      });
    }
  }).observe(document.documentElement, { subtree: true, childList: true });
  document.addEventListener(
    "click",
    (event) => {
      const el = event.target?.closest?.("[data-shipsite-cta]");
      if (el) report("cta_click", el);
    },
    true,
  );
  return true;
}
