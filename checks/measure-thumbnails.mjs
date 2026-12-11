// checks/measure-thumbnails.mjs — recompute the site's domain facts about the
// five thumbnail tiers straight from i.ytimg.com, independently of the tool:
//   1. real pixel dimensions of every tier for the sample video (sharp reads
//      the JPEG headers; the tool and the copy must match these),
//   2. a video without HD tiers answers with the 120×90 grey placeholder or a
//      404 — that absence is what "此视频没有这一档" marks,
//   3. the CORS header the save button's cross-origin fetch depends on.
// Runs from the site root (sharp is a devDependency). One MEASURE line per
// fact; exits 0 only when every fact holds.
import sharp from "sharp";

const samples = [
  {
    id: "dQw4w9WgXcQ",
    tiers: {
      maxresdefault: [1280, 720],
      sddefault: [640, 480],
      hqdefault: [480, 360],
      mqdefault: [320, 180],
      default: [120, 90],
    },
  },
  {
    id: "jNQXAC9IVRw",
    tiers: { maxresdefault: null, sddefault: null, hqdefault: [480, 360], mqdefault: [320, 180] },
  },
];

let pass = true;
const line = (name, ok, value, unit, detail) => {
  if (!ok) pass = false;
  console.log(`MEASURE ${JSON.stringify({ name, ok, value, unit, detail })}`);
};

for (const sample of samples) {
  for (const [key, expected] of Object.entries(sample.tiers)) {
    try {
      const response = await fetch(`https://i.ytimg.com/vi/${sample.id}/${key}.jpg`);
      if (!response.ok) {
        line(
          `${sample.id}/${key} presence`,
          expected === null,
          `http ${response.status}`,
          "status",
          expected === null ? "tier absent (404) — tool must mark 此视频没有这一档" : `expected a real ${expected[0]}×${expected[1]} image`,
        );
        continue;
      }
      const buffer = Buffer.from(await response.arrayBuffer());
      const metadata = await sharp(buffer).metadata();
      const dims = `${metadata.width}x${metadata.height}`;
      if (expected === null) {
        const placeholder = metadata.width <= 120 && metadata.height <= 120;
        line(`${sample.id}/${key} absence`, placeholder, dims, "px", "grey placeholder (≤120px wide) means the tier does not exist");
      } else {
        const exact = metadata.width === expected[0] && metadata.height === expected[1];
        line(`${sample.id}/${key} dimensions`, exact, dims, "px", `expected ${expected[0]}×${expected[1]}`);
      }
    } catch (error) {
      line(`${sample.id}/${key} fetch`, false, "error", "", String(error).slice(0, 120));
    }
  }
}

try {
  const cors = await fetch("https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg");
  const allow = cors.headers.get("access-control-allow-origin");
  line("i.ytimg.com CORS allow-origin", allow === "*", allow ?? "none", "header", "the save button fetches the JPEG cross-origin; without * the download falls back");
} catch (error) {
  line("i.ytimg.com CORS allow-origin", false, "error", "header", String(error).slice(0, 120));
}

process.exit(pass ? 0 : 1);
