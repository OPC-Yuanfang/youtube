// /size/ — the definition page for YouTube thumbnail sizes (1280×720, 16:9,
// 2MB): the long-tail question answered in the site's own words, with the
// reader sent back to the home tool to pull the originals. Same family as
// /contact/: the same header, footer, type and section kit, no new look.
import { Section, Points, Faq, inline } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import type { NativeRouteProps } from "./registry";

export default function SizePage({ route, content, config }: NativeRouteProps) {
  const faq = content.faq ?? [];
  const cta = content.ctas.find((cta) => cta.href === "/");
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
                <Points
                  items={section.items.map((item) => ({ title: item.title, text: item.body }))}
                />
              ) : null}
              {section.id === "extract" && cta ? (
                <p className="yt-backline">
                  <a className="ss-secondary" href={cta.href}>
                    {cta.label}
                  </a>
                </p>
              ) : null}
            </Section>
          ))}
          {faq.length ? (
            <Section id="faq" title="常见问题">
              <Faq
                items={faq.map((entry) => ({ question: entry.question, answer: entry.answer }))}
              />
            </Section>
          ) : null}
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
