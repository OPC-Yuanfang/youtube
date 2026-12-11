// /contact/ — the one page whose job is a genuine way to reach the site: what
// to write on the left, the working form (data-shipsite-contact) right beside
// it, the reply expectation, the limits, and the way back to the tool.
import { inline, Points, Section } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { ContactForm } from "../site/ContactForm";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";

export default function ContactPage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor((config as unknown as { language?: string }).language);
  const write = content.sections.find((section) => section.id === "write");
  const expect = content.sections.find((section) => section.id === "expect");
  const cannot = content.sections.find((section) => section.id === "cannot");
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
          <Section id="write" title={write?.title} lead={write?.body} aside={<ContactForm strings={t} />}>
            {write?.items?.length ? (
              <Points
                items={write.items.map((item) => ({ title: item.title, text: item.body }))}
              />
            ) : null}
          </Section>
          {expect ? <Section id="expect" title={expect.title} lead={expect.body} /> : null}
          {cannot ? (
            <Section id="cannot" title={cannot.title} lead={cannot.body}>
              <p className="yt-backline">
                <a className="ss-secondary" href={backCta?.href ?? "/"}>
                  {backCta?.label ?? t.backToTool}
                </a>
              </p>
            </Section>
          ) : null}
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
