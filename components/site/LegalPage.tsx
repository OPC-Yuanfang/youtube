// Shared body for the legal pages (/privacy/, /terms/, /cookies/): the page's
// own h1 block, each approved section in order, and one way back to the tool.
// The pages themselves stay one-line components; the documents are not
// composed pages, they render their approved copy as written.
import { Section } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import type { PageContent, Route, SiteConfig } from "../../lib/content";

type LegalProps = { route: Route; content: PageContent; config: SiteConfig };

export function LegalPage({ route, content, config }: LegalProps) {
  const t = uiStringsFor((config as unknown as { language?: string }).language);
  const backCta = content.ctas[0];
  return (
    <>
      <SiteHeader route={route} config={config} />
      <main id="main">
        <article className="yt-legal-doc">
          <div className="ss-container yt-page-head">
            <h1>{content.h1}</h1>
            {content.heroText ? <p className="yt-page-lede">{content.heroText}</p> : null}
          </div>
          {content.sections.map((section) => (
            <Section key={section.id} id={section.id} title={section.title}>
              {section.body.split(/\n{2,}/).map((paragraph, index) => (
                // A string child: the kit renders it as paragraphs and keeps the
                // markdown links inside the approved copy live.
                paragraph
              ))}
            </Section>
          ))}
          <Section id="back-to-tool" className="yt-legal-back">
            <p className="yt-backline">
              <a className="ss-secondary" href={backCta?.href ?? "/#tool"}>
                {backCta?.label ?? t.backToTool}
              </a>
            </p>
          </Section>
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
