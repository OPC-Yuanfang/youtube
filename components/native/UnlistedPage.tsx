// /unlisted/ — the long-tail question "can I get the thumbnail of an unlisted
// YouTube video?" answered in the site's own words: the same extraction tool
// as the home page, preset with its editable sample link, the sections from
// the frozen copy, the FAQ, and the page ends handing back to the tool. Same
// family as /size/ and /copyright/: one header, footer, section kit.
import { Faq, Section, inline } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { ThumbExtractTool, SAMPLE_SOURCE } from "./ThumbExtractTool";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";

function navLabel(config: NativeRouteProps["config"], path: string): string | undefined {
  return config.routes.find((route) => route.path === path)?.navLabel;
}

export default function UnlistedPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor((config as unknown as { language?: string }).language);
  const faq = content.faq ?? [];
  const cta = content.ctas.find((entry) => entry.href === "/unlisted/#tool");
  return (
    <>
      <SiteHeader route={route} config={config} />
      <main id="main">
        <article>
          <div className="ss-container yt-page-head">
            <h1>{content.h1}</h1>
            {content.heroText ? <p className="yt-page-lede">{inline(content.heroText)}</p> : null}
          </div>
          <Section id="tool" title={t.toolLabel}>
            {/* The page's preset: the same engine as the home page, opened on
                its editable sample link, refillable in one click beside the
                preset (the copy's 一键填入). */}
            <ThumbExtractTool
              strings={t}
              templates={[{ id: "sample", label: t.templateSample, source: SAMPLE_SOURCE }]}
            />
          </Section>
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
              {/* The size table and the copyright guide answer this page's next
                  questions (which tier is which; may I use what was saved); the
                  links carry the routes' own nav labels, not new copy. */}
              <p className="yt-backline">
                {t.relatedReading}{" "}
                <a href="/size/">{navLabel(config, "/size/")}</a>
                {" · "}
                <a href="/copyright/">{navLabel(config, "/copyright/")}</a>
              </p>
            </div>
          ) : null}
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
