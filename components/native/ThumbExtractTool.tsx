"use client";

// The thumb-extract tool: paste a YouTube link or 11-character video ID, the
// five standard thumbnail resolutions are probed on i.ytimg.com in the
// visitor's browser (nothing is uploaded anywhere), and each available tier
// lands in the wall as a viewfinder frame with its real pixel size and a
// save button (fetch → blob → download; i.ytimg.com answers CORS *).
// Every word it shows comes from lib/ui-strings by key.

import { useCallback, useEffect, useRef, useState } from "react";
import { PrimaryAction, ToolFrame } from "../Layout";
import { formatMessage, type UiStrings } from "../../lib/ui-strings";
import { track } from "../../lib/shipsite-events";
import { downloadZip } from "client-zip";

type TierKey = "maxresdefault" | "sddefault" | "hqdefault" | "mqdefault" | "default";

const TIERS: TierKey[] = ["maxresdefault", "sddefault", "hqdefault", "mqdefault", "default"];

type TierResult = { key: TierKey; available: boolean; width: number; height: number };

// i.ytimg.com serves each tier at a fixed size when the tier exists (its grey
// 120×90 placeholder is the missing-tier mark), so the wall opens on the
// canonical pixels the moment a run starts and corrects them to the measured
// values as each image arrives — the result is on screen at once, on any
// network.
const EXPECTED: Record<TierKey, [number, number]> = {
  maxresdefault: [1280, 720],
  sddefault: [640, 480],
  hqdefault: [480, 360],
  mqdefault: [320, 180],
  default: [120, 90],
};
type ToolState = "idle" | "working" | "result" | "error";
type ErrorCode = "invalid_input" | "no_tiers" | "network";

// The sample the tool opens with: the video the acceptance samples exercise.
// Exported so a preset page can reuse the same demo link for its own template.
export const SAMPLE_SOURCE = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
const ID_RE = /^[A-Za-z0-9_-]{11}$/;

function parseVideoId(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  if (ID_RE.test(value)) return value;
  const patterns = [
    /youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{11})/i,
    /youtu\.be\/([A-Za-z0-9_-]{11})/i,
  ];
  for (const pattern of patterns) {
    const match = value.match(pattern);
    if (match) return match[1];
  }
  return null;
}

/** Load one tier's thumbnail and measure it: a 120×90 grey placeholder means YouTube has no such tier. */
function probeTier(videoId: string, key: TierKey): Promise<TierResult> {
  return new Promise((resolve) => {
    let settledOnce = false;
    const finish = (result: TierResult) => {
      if (!settledOnce) {
        settledOnce = true;
        resolve(result);
      }
    };
    const image = new Image();
    image.onload = () => {
      const placeholder = image.naturalWidth <= 120 && key !== "default";
      finish({ key, available: !placeholder, width: image.naturalWidth, height: image.naturalHeight });
    };
    image.onerror = () => finish({ key, available: false, width: 0, height: 0 });
    // A network that neither loads nor refuses (a silent proxy drop) must not
    // hold the run open: the probe gives up and counts the tier unreachable.
    window.setTimeout(() => finish({ key, available: false, width: 0, height: 0 }), 15_000);
    image.src = `https://i.ytimg.com/vi/${videoId}/${key}.jpg`;
  });
}

const tierLabel = (t: UiStrings, key: TierKey): string =>
  ({ maxresdefault: t.tierMaxres, sddefault: t.tierSd, hqdefault: t.tierHq, mqdefault: t.tierMq, default: t.tierDefault })[key];

/** The viewfinder motif: the frame's size steps down with the tier's real pixels. */
const frameWidth = (tier: TierResult): number =>
  tier.width > 640 ? 340 : tier.width > 480 ? 220 : tier.width > 320 ? 180 : tier.width > 120 ? 130 : 90;

type SaveFormat = "jpg" | "png" | "webp";

/** Re-encode the fetched JPEG to PNG or WebP in the browser, at the source's own pixel size. */
async function convertBlob(blob: Blob, format: Exclude<SaveFormat, "jpg">): Promise<Blob | null> {
  try {
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.drawImage(bitmap, 0, 0);
    bitmap.close();
    return await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, format === "png" ? "image/png" : "image/webp", 0.95),
    );
  } catch {
    return null;
  }
}

export type ThumbTemplate = { id: string; label: string; source: string };

export function ThumbExtractTool({ strings: t, templates }: { strings: UiStrings; templates?: ThumbTemplate[] }) {
  // A page may preset the tool with its own sample template; with none the
  // tool opens on the shared sample, exactly as before.
  const [source, setSource] = useState(templates?.[0]?.source ?? SAMPLE_SOURCE);
  const [state, setState] = useState<ToolState>("idle");
  const [errorCode, setErrorCode] = useState<ErrorCode | null>(null);
  const [videoId, setVideoId] = useState<string | null>(null);
  const [results, setResults] = useState<TierResult[]>([]);
  const [done, setDone] = useState(0);
  const [saving, setSaving] = useState<TierKey | null>(null);
  const [saveFailed, setSaveFailed] = useState<TierKey | null>(null);
  const [saveFormat, setSaveFormat] = useState<SaveFormat>("jpg");
  const [copied, setCopied] = useState<TierKey | null>(null);
  const [copyFailed, setCopyFailed] = useState<TierKey | null>(null);
  const [zipping, setZipping] = useState(false);
  const [zipFailed, setZipFailed] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  // The run token: a reset or a newer run invalidates probes still in flight.
  const runRef = useRef(0);
  const runBusyRef = useRef(false);

  // The recipe's entrance animation keys on html[data-state=result]; keep the
  // document in step with the tool (and back to idle when the page unmounts).
  useEffect(() => {
    document.documentElement.dataset.state = state;
    return () => {
      document.documentElement.dataset.state = "idle";
    };
  }, [state]);

  const ready = source.trim().length > 0;
  const total = TIERS.length;
  const workingText = formatMessage(t.workingLine, { done: String(done), total: String(total) });
  const bestTier = results.find((tier) => tier.available);

  const extract = useCallback(async () => {
    if (runBusyRef.current) return;
    const id = parseVideoId(source);
    if (!id) {
      setResults([]);
      setErrorCode("invalid_input");
      setState("error");
      return;
    }
    runBusyRef.current = true;
    const run = ++runRef.current;
    setErrorCode(null);
    setVideoId(id);
    setDone(0);
    // The wall opens at once on the tiers' canonical sizes; the probes below
    // confirm each tier's real pixels (and YouTube's missing-tier mark) as the
    // images arrive.
    setResults(TIERS.map((key) => ({ key, available: true, width: EXPECTED[key][0], height: EXPECTED[key][1] })));
    setState("working");
    const settled: TierResult[] = [];
    let unreachable = 0;
    await Promise.all(
      TIERS.map(async (key, index) => {
        const result = await probeTier(id, key);
        if (run !== runRef.current) return;
        if (!result.available && result.width === 0) unreachable += 1;
        settled[index] = result;
        setResults((current) => current.map((row, at) => (at === index ? result : row)));
        setDone((current) => current + 1);
      }),
    );
    runBusyRef.current = false;
    if (run !== runRef.current) return;
    if (!settled.some((tier) => tier.available)) {
      setErrorCode(unreachable === TIERS.length ? "network" : "no_tiers");
      setState("error");
      return;
    }
    setState("result");
  }, [source]);

  const save = useCallback(
    async (tier: TierResult, format: SaveFormat) => {
      if (!videoId) return;
      setSaving(tier.key);
      const url = `https://i.ytimg.com/vi/${videoId}/${tier.key}.jpg`;
      try {
        const response = await fetch(url, { mode: "cors" });
        if (!response.ok) throw new Error(String(response.status));
        let blob = await response.blob();
        let ext: SaveFormat = "jpg";
        if (format !== "jpg") {
          // Convert: same pixels, new container — never a resize or a quality loss beyond the format itself.
          const converted = await convertBlob(blob, format);
          if (!converted) throw new Error("convert-failed");
          blob = converted;
          ext = format;
        }
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = `${videoId}-${tier.key}.${ext}`;
        document.body.append(link);
        link.click();
        link.remove();
        // The site counts the download itself at the moment the visitor acts; the kit sees this
        // own report and skips its duplicate (one export per press, either download path).
        track("export", { format: ext, tier: tier.key });
        window.setTimeout(() => URL.revokeObjectURL(link.href), 30_000);
      } catch {
        window.open(url, "_blank", "noopener");
        track("export", { format, tier: tier.key, fallback: true });
        setSaveFailed(tier.key);
      } finally {
        setSaving(null);
      }
    },
    [videoId],
  );

  // 复制直链: the tier's own public i.ytimg.com address, straight to the clipboard.
  const copyTierLink = useCallback(
    async (tier: TierResult) => {
      if (!videoId) return;
      const url = `https://i.ytimg.com/vi/${videoId}/${tier.key}.jpg`;
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        const holder = document.createElement("textarea");
        holder.value = url;
        holder.setAttribute("readonly", "");
        holder.style.position = "fixed";
        holder.style.opacity = "0";
        document.body.append(holder);
        holder.select();
        const copiedLegacy = document.execCommand("copy");
        holder.remove();
        if (!copiedLegacy) {
          setCopyFailed(tier.key);
          window.setTimeout(() => setCopyFailed(null), 4000);
          return;
        }
      }
      setCopied(tier.key);
      window.setTimeout(() => setCopied(null), 1600);
    },
    [videoId],
  );

  // 五档打包 ZIP: every available tier of this video into one archive, built
  // in the browser (client-zip); a fetch that fails leaves the note and the
  // per-tier saves still work.
  const saveAllZip = useCallback(async () => {
    if (!videoId) return;
    setZipping(true);
    setZipFailed(false);
    try {
      const available = results.filter((tier) => tier.available);
      if (!available.length) throw new Error("empty");
      const files = await Promise.all(
        available.map(async (tier) => ({
          name: `${videoId}-${tier.key}.jpg`,
          input: await fetch(`https://i.ytimg.com/vi/${videoId}/${tier.key}.jpg`, { mode: "cors" }).then((response) => {
            if (!response.ok) throw new Error(String(response.status));
            return response.blob();
          }),
        })),
      );
      const archive = await downloadZip(files).blob();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(archive);
      link.download = `${videoId}-thumbnails.zip`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 30_000);
      track("export", { format: "zip", count: String(files.length) });
    } catch {
      setZipFailed(true);
    } finally {
      setZipping(false);
    }
  }, [videoId, results]);

  const reset = useCallback(() => {
    runRef.current += 1; // probes still in flight belong to a finished run
    runBusyRef.current = false;
    setSource("");
    setResults([]);
    setErrorCode(null);
    setVideoId(null);
    setDone(0);
    setState("idle");
    inputRef.current?.focus();
  }, []);

  // A preset template fills its sample in one click. It never throws away a
  // finished result (the visitor's work stays on screen); only a working or
  // errored run is stopped, like a reset.
  const applyTemplate = useCallback(
    (templateSource: string) => {
      setSource(templateSource);
      if (state === "result") {
        setErrorCode(null);
        return;
      }
      runRef.current += 1; // probes still in flight belong to a finished run
      runBusyRef.current = false;
      setResults([]);
      setErrorCode(null);
      setVideoId(null);
      setDone(0);
      setState("idle");
    },
    [state],
  );

  const inputPart = (
    <div>
      <div className="ss-field">
        <label className="ss-field-label" htmlFor="yt-src">{t.sourceLabel}</label>
        <div className="ss-field-control">
          <input
            ref={inputRef}
            id="yt-src"
            name="source"
            type="text"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            placeholder={t.sourcePlaceholder}
            value={source}
            data-tool-input="source"
            aria-invalid={state === "error" && errorCode === "invalid_input" ? true : undefined}
            aria-describedby="yt-src-hint"
            onChange={(event) => {
              setSource(event.target.value);
              if (state === "error") {
                setErrorCode(null);
                setState("idle");
              }
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void extract();
              }
            }}
          />
        </div>
        <p className="ss-field-hint" id="yt-src-hint">{t.sourceHint}</p>
      </div>
      <div className="ss-run-row capability-actions">
        <PrimaryAction
          className="primary"
          data-tool-primary
          data-jtbd-action="extract"
          aria-disabled={!ready || undefined}
          aria-busy={state === "working" || undefined}
          onClick={() => {
            if (!ready) {
              inputRef.current?.focus();
              return;
            }
            void extract();
          }}
        >
          {state === "working" ? t.extractWorking : ready ? t.extractReady : t.extractNotReady}
        </PrimaryAction>
        <span className="ss-field-hint">{t.runNote}</span>
        {source ? (
          <button type="button" className="ss-secondary yt-reset" onClick={reset}>
            {t.reset}
          </button>
        ) : null}
        {templates?.length ? (
          <span className="ss-run-row" role="group" aria-label={t.templateGroup}>
            {templates.map((template) => (
              <button
                key={template.id}
                type="button"
                className="ss-secondary yt-reset"
                onClick={() => applyTemplate(template.source)}
              >
                {template.label}
              </button>
            ))}
          </span>
        ) : null}
      </div>
      <p className="ss-pro-line">
        {t.proLine}
        <a href="/pricing/">{t.proLineLink}</a>。
      </p>
    </div>
  );

  const showingWall = state === "working" || state === "result";

  const resultPart = (
    <div>
      {state === "working" ? (
        <div className="ss-workline" aria-live="polite">
          <span className="ss-workbar" aria-hidden="true"><i /></span>
          <span role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
            {workingText}
          </span>
        </div>
      ) : null}
      <div data-tool-output id="yt-output" className={showingWall ? "ss-result" : "yt-output-hint"} aria-live="polite">
        {showingWall ? (
          <>
            {state === "result" && bestTier ? (
              <p className="yt-done" role="status">
                {formatMessage(t.doneLine, {
                  count: String(results.filter((tier) => tier.available).length),
                  tier: tierLabel(t, bestTier.key),
                  size: `${bestTier.width}×${bestTier.height}`,
                })}
              </p>
            ) : null}
            <div className="yt-format-row">
              <label className="ss-field-label" htmlFor="yt-format">{t.saveFormatLabel}</label>
              <select
                id="yt-format"
                className="ss-select"
                value={saveFormat}
                onChange={(event) => setSaveFormat(event.target.value as SaveFormat)}
              >
                <option value="jpg">{t.saveFormatJpg}</option>
                <option value="png">{t.saveFormatPng}</option>
                <option value="webp">{t.saveFormatWebp}</option>
              </select>
              <span className="ss-field-hint yt-format-hint">{t.saveFormatHint}</span>
              <button
                type="button"
                className="ss-secondary yt-zip"
                data-download="zip"
                aria-busy={zipping || undefined}
                onClick={() => void saveAllZip()}
              >
                {zipping ? t.zipping : t.zipAll}
              </button>
              {zipFailed ? <span className="tier-note" role="status">{t.zipFailed}</span> : null}
            </div>
            <div className="tier-wall">
            {results.map((tier, index) => {
              const label = tierLabel(t, tier.key);
              const best = results.findIndex((probe) => probe.available);
              const url = videoId ? `https://i.ytimg.com/vi/${videoId}/${tier.key}.jpg` : "";
              return (
                <div className="tier-row" key={tier.key}>
                  {tier.available ? (
                    <span
                      className={index === best ? "tier-frame hi" : "tier-frame"}
                      style={{ width: frameWidth(tier), aspectRatio: `${tier.width} / ${tier.height}` }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- the thumbnail is YouTube's own URL, never a local asset */}
                      <img
                        src={url}
                        alt={formatMessage(t.previewAlt, { tier: label, size: `${tier.width}×${tier.height}` })}
                        width={tier.width}
                        height={tier.height}
                        loading="lazy"
                      />
                    </span>
                  ) : null}
                  <div className="tier-meta">
                    <span className="tier-name">{label}</span>
                    {index === best && tier.available ? (
                      <span className="tier-badge">{t.badgeBest}</span>
                    ) : null}
                    <span className="tier-file">{tier.key}.jpg</span>
                    {tier.available ? (
                      <>
                        <span className="tier-size">{tier.width}×{tier.height}</span>
                        <button
                          type="button"
                          className="tier-save"
                          data-download={tier.key}
                          aria-busy={saving === tier.key || undefined}
                          onClick={() => void save(tier, saveFormat)}
                        >
                          {saving === tier.key ? t.savingTier : index === best ? t.saveTier : t.saveTierShort}
                        </button>
                        <button type="button" className="tier-copy" data-copy={tier.key} onClick={() => void copyTierLink(tier)}>
                          {copied === tier.key ? t.copied : t.copyLink}
                        </button>
                        {saveFailed === tier.key ? (
                          <span className="tier-note" role="status">{t.saveFailed}</span>
                        ) : null}
                        {copyFailed === tier.key ? (
                          <span className="tier-note" role="status">{t.copyFailed}</span>
                        ) : null}
                      </>
                    ) : (
                      <span className="tier-missing">{t.missingTier}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
            <p className="yt-save-note">{t.saveNote}{" "}<a href="/terms/">{t.saveNoteLink}</a></p>
          </>
        ) : state === "error" ? (
          <p className="err" role="alert">
            {errorCode === "invalid_input" ? t.errorInvalid : errorCode === "network" ? t.errorNetwork : t.errorNone}
          </p>
        ) : state === "idle" ? (
          <p className="ss-field-hint yt-idle">{t.idleHint}</p>
        ) : null}
      </div>
    </div>
  );

  return (
    <div data-tool="thumb-extract" data-capability="yt-thumbnail-fetch" data-operation="tool-spec" data-state={state}>
      <ToolFrame
        id="yt-tool"
        label={t.toolLabel}
        state={state}
        error={state === "error" ? (errorCode ?? "error") : undefined}
        input={inputPart}
        result={resultPart}
        options={<p className="ss-field-hint">{t.moreOptionsNote}</p>}
        optionsLabel={t.moreOptions}
        className="yt-tool"
      />
    </div>
  );
}
