// / — the home and the tool's own page. First screen: one compact title line
// and the tool card (input + run row on the left, the tier wall result on the
// right, one white card). Below, the page's approved sections in order: how
// it works (three steps + the tiers table + the ladder figure), FAQ (first
// entry open, as drawn), and the closing that hands back to #tool.
import { Closing, HeroTool, Section, inline } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { ThumbExtractTool } from "./ThumbExtractTool";
import { formatMessage, uiStringsFor, type UiStrings } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";

type TierTable = { caption?: string; columns?: string[]; rows?: { cells: string[] }[]; lastCheckedAt?: string };
type Step = { title: string; body: string };
type FaqEntry = { question: string; answer: string };

/** The five resolutions as a stepped ladder of frames — drawn from the tiers' real pixel ratios. */
function LadderSvg() {
  const frames = [
    { w: 178, h: 100, label: "1280×720" },
    { w: 103, h: 77, label: "640×480" },
    { w: 84, h: 63, label: "480×360" },
    { w: 60, h: 34, label: "320×180" },
    { w: 42, h: 32, label: "120×90" },
  ];
  const gap = 14;
  const baseline = 118;
  let x = 0;
  const shapes = frames.map((frame) => {
    const shape = { x, y: baseline - frame.h, w: frame.w, h: frame.h, labelX: x + frame.w / 2, label: frame.label };
    x += frame.w + gap;
    return shape;
  });
  const total = x - gap;
  return (
    <svg viewBox={`0 0 ${total} 146`} aria-hidden="true" focusable="false">
      {shapes.map((shape, index) => (
        <g key={shape.label}>
          <rect
            x={shape.x}
            y={shape.y}
            width={shape.w}
            height={shape.h}
            rx={6}
            fill="var(--surface-alt)"
            stroke={index === 0 ? "var(--accent)" : "var(--line-strong)"}
            strokeWidth={index === 0 ? 2 : 1.5}
          />
          <text
            x={shape.labelX}
            y={138}
            textAnchor="middle"
            fontSize={10.5}
            fontFamily="var(--mono)"
            fill="var(--text-soft)"
          >
            {shape.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

function HowItWorks({ section, strings: t }: { section: { id: string; title?: string; body?: string }; strings: UiStrings }) {
  const table = (section as unknown as { table?: unknown }).table as TierTable | undefined;
  const steps = ((section as unknown as { steps?: unknown }).steps as Step[] | undefined) ?? [];
  const aside = (
    <div>
      {table?.rows?.length ? (
        <>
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
                {table.rows.map((row) => (
                  <tr key={row.cells.join("|")}>
                    {row.cells.map((cell, index) => (
                      <td key={index} className={index === 1 ? "yt-mono" : undefined}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
      <figure className="yt-ladder">
        <LadderSvg />
        <figcaption>{t.ladderCaption}</figcaption>
      </figure>
    </div>
  );
  return (
    <Section id="how-it-works" title={section.title} lead={section.body} aside={aside}>
      <ol className="yt-steps">
        {steps.map((step) => (
          <li key={step.title}>
            <div>
              <strong>{step.title}</strong>
              <p>{inline(step.body)}</p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}

export default function HomePage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor((config as unknown as { language?: string }).language);
  const tool = content.sections.find((section) => section.id === "tool");
  const faqItems = (content as unknown as { faq?: FaqEntry[] }).faq ?? [];
  const cta = content.ctas?.[0];
  return (
    <>
      <SiteHeader route={route} config={config} />
      <main id="main">
        <HeroTool id="tool" title={content.h1} intro={tool?.body ?? content.heroText}>
          <ThumbExtractTool strings={t} />
        </HeroTool>
        {content.sections.map((section) => {
          if (section.id === "tool") return null; // it is the intro under the hero's tool
          if (section.id === "how-it-works") {
            return <HowItWorks key={section.id} section={section} strings={t} />;
          }
          if (section.id === "faq") {
            return (
              <Section key={section.id} id="faq" title={section.title} lead={section.body}>
                {/* As drawn: the first entry stands open; answers keep their markdown links. */}
                <div className="ss-faq">
                  {faqItems.map((entry, index) => (
                    <details key={entry.question} open={index === 0 ? true : undefined}>
                      <summary>{entry.question}</summary>
                      <div>{inline(entry.answer)}</div>
                    </details>
                  ))}
                </div>
                {/* The size guide answers the reader's next question (what size to make); a related link, not new copy. */}
                <p className="yt-backline">
                  {t.sizeGuideLead}{" "}
                  <a href="/size/">{t.sizeGuideLink}</a>
                </p>
              </Section>
            );
          }
          if (section.id === "start") {
            return (
              <Closing
                key={section.id}
                id="start"
                title={section.title}
                line={section.body}
                action={
                  <a className="ss-primary" href="#tool">
                    {cta?.label ?? t.extractReady}
                  </a>
                }
              />
            );
          }
          return (
            <Section key={section.id} id={section.id} title={section.title} lead={section.body} />
          );
        })}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
