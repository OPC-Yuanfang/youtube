// /mobile-save/ — the device-operation question "how do I actually save the
// thumbnail to my phone's photo library?" answered in the site's own words:
// the three steps and the per-platform save paths get the rule cards (equal
// width, like every gallery on the site), the FAQ closes, and the page hands
// back to the home tool where the images are actually previewed. Same family
// as /size/ and /hd/: one header, footer, section kit, no new tool.
import { Faq, Section, inline } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";

export default function MobileSavePage({ route, content, config }: NativeRouteProps) {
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
          {content.sections.map((section) => (
            <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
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
          ))}
          {faq.length ? (
            <Section id="faq" title={t.faqTitle}>
              <Faq items={faq.map((entry) => ({ question: entry.question, answer: entry.answer }))} />
            </Section>
          ) : null}
          {cta ? (
            <div className="ss-container yt-backline-wrap">
              <p className="yt-backline">
                <a className="ss-primary" href={cta.href}>
                  {cta.label}
                </a>
              </p>
              {/* The size table and the HD guide answer this page's next
                  questions (which tier is which; which tier is the original);
                  the links carry the routes' own nav labels, not new copy. */}
              <p className="yt-backline">
                {t.relatedReading}{" "}
                <a href="/size/">{config.routes.find((entry) => entry.path === "/size/")?.navLabel}</a>
                {" · "}
                <a href="/hd/">{config.routes.find((entry) => entry.path === "/hd/")?.navLabel}</a>
              </p>
            </div>
          ) : null}
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
