// /contact/ — the one page whose job is a genuine way to reach the site: the
// approved notes in one column, in the content's own order, the working form
// (data-shipsite-contact) beside them where the eye lands, and the way back
// to the tool at the end.
import { inline } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { ContactForm } from "../site/ContactForm";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";

export default function ContactPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor((config as unknown as { language?: string }).language);
  const backCta = content.ctas[0];
  return (
    <>
      <SiteHeader route={route} config={config} />
      <main id="main">
        <article>
          <div className="ss-container yt-page-head">
            <h1>{content.h1}</h1>
            {content.heroText ? <p className="yt-page-lede">{inline(content.heroText)}</p> : null}
          </div>
          <div className="ss-container contact-layout">
            <div className="contact-notes">
              {content.sections.map((section) => (
                <section key={section.id} id={section.id} className="contact-note">
                  <h2 className="text-title">{section.title}</h2>
                  <p>{inline(section.body)}</p>
                </section>
              ))}
            </div>
            <aside className="contact-aside">
              <ContactForm strings={t} />
            </aside>
          </div>
          <div className="ss-container yt-backline-wrap">
            <p className="yt-backline">
              <a className="ss-secondary" href={backCta?.href ?? "/"}>
                {backCta?.label ?? t.backToTool}
              </a>
            </p>
          </div>
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
