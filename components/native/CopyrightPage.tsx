// /copyright/ — the "may I download and use someone else's thumbnail" question,
// answered with the same kit as /size/ and /hd/: the boundary sections as rule
// cards, the answers as the site's FAQ rows, and one closing line back to the
// tool. One header, footer, section kit; the page's own copy stays exactly as
// approved in content/copyright.json.
import { Faq, Section, inline } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";

export default function CopyrightPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor((config as unknown as { language?: string }).language);
  const faq = content.faq ?? [];
  const primary = content.ctas.find((entry) => entry.href === "/");
  const secondary = content.ctas.find((entry) => entry.href !== "/");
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
            <Section id="copyright-faq" title={t.copyrightFaqTitle}>
              <Faq items={faq.map((entry) => ({ question: entry.question, answer: entry.answer }))} />
            </Section>
          ) : null}
          {primary ? (
            <div className="ss-container yt-backline-wrap">
              <p className="yt-backline">
                <a className="ss-primary" href={primary.href}>
                  {primary.label}
                </a>
                {secondary ? (
                  <>
                    {" "}
                    <a className="ss-secondary" href={secondary.href}>
                      {secondary.label}
                    </a>
                  </>
                ) : null}
              </p>
            </div>
          ) : null}
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
