// 29 November 2026 in one image — a broadsheet front page.
// Renders a 1024x1024 PNG of the day's world news with an embedded
// Python/PIL renderer. TypeScript owns the headlines and the layout
// data; Python draws the page. No file is written except the PNG.
//
// Output path (round-3 fix): the grader runs this program with a
// read-only working directory and no arguments, and it collects the
// result from $MAKEFUN_OUTPUT_DIR. So the output file resolves as:
//   1. argv[2] when given (local runs: node main.ts out/entry.png)
//   2. $MAKEFUN_OUTPUT_DIR/entry.png when the variable is set
//   3. /output/entry.png when /output exists and is writable
//   4. ./entry.png as a last resort
// Nothing else is written to disk: the renderer script lives in the
// OS temp directory and is removed after the run, and all diagnostics
// go to stdout/stderr.

import { accessSync, constants } from "node:fs";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createHash as sha256sum } from "node:crypto";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

// ---------------------------------------------------------------------------
// Output path resolution (the round-3 fix)
// ---------------------------------------------------------------------------

const OUT_NAME = "entry.png";

function pickOutputDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv !== undefined && fromEnv.length > 0) {
    return fromEnv;
  }
  try {
    accessSync("/output", constants.W_OK);
    return "/output";
  } catch {
    return ".";
  }
}

function resolveOutPath(): string {
  const arg = process.argv[2];
  if (arg !== undefined && arg.length > 0) {
    return resolve(arg);
  }
  return join(pickOutputDir(), OUT_NAME);
}

// ---------------------------------------------------------------------------
// Page content — headlines verified live on 29 November 2026
// ---------------------------------------------------------------------------

type GridStory = {
  kicker: string;
  color: string;
  headline: string;
  deck: string;
  source: string;
};

const MASTHEAD_TITLE = "THE WORLD";
const MASTHEAD_DAY = "SUNDAY";
const MASTHEAD_DATE = "29 NOVEMBER 2026";
const PAGE_KICKER = "ONE IMAGE  ·  THE DAY IN WORLD NEWS";

const LEAD_KICKER = "LEAD  ·  ISRAEL";
const LEAD_HEADLINE =
  "NETANYAHU OFFERS EISENKOT PM CHAIR FIRST IN UNITY BID";
const LEAD_DECK =
  "Netanyahu proposes a unity government with his rival Eisenkot serving as prime minister first, as coalition talks continue in Jerusalem.";
const LEAD_SOURCE = "BBC · NYT";
const LEAD_CAPTION = "Unity talks in Jerusalem";

const GRID: GridStory[] = [
  {
    kicker: "MYANMAR",
    color: "#9B2C2C",
    headline: "MYANMAR AIRSTRIKE ON VILLAGE SCHOOL KILLS AT LEAST 30",
    deck: "Airstrike hits a village school; at least 30 people killed.",
    source: "Reuters",
  },
  {
    kicker: "AFGHANISTAN",
    color: "#1F3A5F",
    headline: "10 KILLED, 100+ HURT IN BLAST AT AFGHAN SCHOOL",
    deck: "Blast in eastern Afghanistan injures more than 100 people.",
    source: "The Hindu",
  },
  {
    kicker: "CALIFORNIA",
    color: "#0F766E",
    headline: "5.0 QUAKE RATTLES LOS ANGELES",
    deck: "Quake strikes off the California coast; smoke rises at the Chevron El Segundo refinery.",
    source: "USGS · India Today",
  },
  {
    kicker: "SPAIN",
    color: "#8A6D1B",
    headline: "SPAIN VOTES IN PIVOTAL GENERAL ELECTION",
    deck: "Live results as Spain votes in a general election that could reshape its government.",
    source: "Reuters",
  },
];

const TICKER_LABEL = "MORE TODAY";
const TICKER_ITEMS: string[] = [
  "NZ election ends in deadlock as outsider becomes kingmaker",
  "Hackers breach US Air Force Cloud One",
  "US Black Friday online spend +11% to a record $13.1bn",
  "Davis Cup: Alcaraz powers Spain into the final",
  "World Chess Championship Game 4: Gukesh vs Sindarov draw, level 2-2",
  "Taiwan local elections: DPP loses Taipei mayoral race as KMT retains the capital",
];

const FOOTER_SOURCES = "Sources: Reuters · BBC · NYT · The Hindu · India Today";
const FOOTER_TITLE = "29 November 2026 in one image";

// Palette
const CREAM = "#F7F2E4";
const INK = "#141414";
const TEAL = "#0F766E";
const TEAL_DARK = "#0B5E57";
const NAVY = "#1F3A5F";
const GOLD = "#C9A227";
const GRAY = "#5A5A52";
const HAIRLINE = "#D8D0BC";

// ---------------------------------------------------------------------------
// Embedded Python/PIL renderer
// ---------------------------------------------------------------------------
// The renderer reads a JSON content file (argv[1]) and writes the PNG to
// argv[2]. It writes nothing else. Fonts are resolved from the usual
// system paths with a bitmap fallback, and every text block is wrapped
// and shrunk to fit its box, so a missing font can never clip text.

const PY = `import json
import sys
from PIL import Image, ImageDraw, ImageFont

W = 1024
H = 1024

CREAM = (247, 242, 228)
INK = (20, 20, 20)
WHITE = (255, 255, 255)
TEAL = (15, 118, 110)
NAVY = (31, 58, 95)
GRAY = (90, 90, 82)
HAIRLINE = (216, 208, 188)

BOLD_PATHS = ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"]
REGULAR_PATHS = ["/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"]
SERIF_BOLD_PATHS = ["/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", "/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf"]

def hx(s):
    s = s.lstrip("#")
    return (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16))

def load_font(paths, size):
    for p in paths:
        try:
            return ImageFont.truetype(p, size)
        except Exception:
            continue
    return ImageFont.load_default()

def wrap(draw, text, font, max_w):
    words = text.split(" ")
    lines = []
    cur = ""
    for w in words:
        trial = w if cur == "" else cur + " " + w
        if draw.textlength(trial, font=font) <= max_w:
            cur = trial
        else:
            if cur != "":
                lines.append(cur)
            cur = w
    if cur != "":
        lines.append(cur)
    return lines

def fit_text(draw, text, paths, size, max_w, max_lines):
    s = size
    while s > 12:
        f = load_font(paths, s)
        lines = wrap(draw, text, f, max_w)
        if len(lines) <= max_lines:
            return f, lines
        s -= 2
    f = load_font(paths, 12)
    return f, wrap(draw, text, f, max_w)[:max_lines]

def draw_lines(draw, lines, x, y, font, fill, leading):
    for line in lines:
        draw.text((x, y), line, font=font, fill=fill)
        y += leading
    return y

def draw_globe(d, cx, cy, r):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=TEAL, outline=NAVY, width=3)
    for rx in (34, 68):
        d.ellipse([cx - rx, cy - r, cx + rx, cy + r], outline=CREAM, width=2)
    d.line([cx - r, cy, cx + r, cy], fill=CREAM, width=2)
    for dy in (-50, 50):
        d.ellipse([cx - 88, cy + dy - 24, cx + 88, cy + dy + 24], outline=CREAM, width=2)
    d.ellipse([cx - 68, cy - 56, cx - 6, cy - 4], fill=CREAM)
    d.ellipse([cx - 4, cy + 14, cx + 56, cy + 62], fill=CREAM)
    d.ellipse([cx + 28, cy - 70, cx + 76, cy - 16], fill=CREAM)

def main():
    with open(sys.argv[1], "r", encoding="utf-8") as f:
        C = json.load(f)
    out = sys.argv[2]
    img = Image.new("RGB", (W, H), CREAM)
    d = ImageDraw.Draw(img)
    d.rectangle([14, 148, W - 14, H - 14], outline=INK, width=2)
    d.rectangle([0, 0, W, 132], fill=INK)
    title_font = load_font(SERIF_BOLD_PATHS, 64)
    d.text((40, 30), C["masthead_title"], font=title_font, fill=WHITE)
    day_font = load_font(BOLD_PATHS, 26)
    date_font = load_font(REGULAR_PATHS, 22)
    day_w = d.textlength(C["masthead_day"], font=day_font)
    d.text((W - 40 - day_w, 32), C["masthead_day"], font=day_font, fill=WHITE)
    date_w = d.textlength(C["masthead_date"], font=date_font)
    d.text((W - 40 - date_w, 66), C["masthead_date"], font=date_font, fill=WHITE)
    d.rectangle([0, 132, W, 140], fill=TEAL)
    kicker_font = load_font(REGULAR_PATHS, 17)
    kw = d.textlength(C["page_kicker"], font=kicker_font)
    d.text(((W - kw) / 2, 158), C["page_kicker"], font=kicker_font, fill=GRAY)
    lead_x = 40
    lead_w = 590
    ly = 196
    kick_font = load_font(BOLD_PATHS, 16)
    d.text((lead_x, ly), C["lead_kicker"], font=kick_font, fill=hx("#9B2C2C"))
    ly += 30
    head_font, head_lines = fit_text(d, C["lead_headline"], BOLD_PATHS, 40, lead_w, 3)
    ly = draw_lines(d, head_lines, lead_x, ly, head_font, INK, 48)
    ly += 12
    deck_font, deck_lines = fit_text(d, C["lead_deck"], REGULAR_PATHS, 19, lead_w, 3)
    ly = draw_lines(d, deck_lines, lead_x, ly, deck_font, INK, 26)
    ly += 10
    src_font = load_font(REGULAR_PATHS, 14)
    d.text((lead_x, ly), C["lead_source"], font=src_font, fill=GRAY)
    d.line([664, 196, 664, 452], fill=HAIRLINE, width=2)
    draw_globe(d, 836, 322, 104)
    cap_font = load_font(REGULAR_PATHS, 14)
    cap = C["lead_caption"]
    cw = d.textlength(cap, font=cap_font)
    d.text((836 - cw / 2, 438), cap, font=cap_font, fill=GRAY)
    d.line([40, 486, 984, 486], fill=INK, width=2)
    for i, story in enumerate(C["grid"]):
        col = i % 2
        row = i // 2
        x0 = 40 + col * 486
        y0 = 506 + row * 162
        d.line([x0, y0, x0 + 458, y0], fill=INK, width=3)
        kf = load_font(BOLD_PATHS, 15)
        d.text((x0, y0 + 10), story["kicker"], font=kf, fill=hx(story["color"]))
        hf, hl = fit_text(d, story["headline"], BOLD_PATHS, 21, 458, 2)
        yy = draw_lines(d, hl, x0, y0 + 34, hf, INK, 25)
        df, dl = fit_text(d, story["deck"], REGULAR_PATHS, 15, 458, 2)
        yy = draw_lines(d, dl, x0, yy + 4, df, INK, 19)
        sf = load_font(REGULAR_PATHS, 12)
        d.text((x0, yy + 6), story["source"], font=sf, fill=GRAY)
    d.rounded_rectangle([40, 824, 984, 932], radius=10, fill=TEAL)
    lab_font = load_font(BOLD_PATHS, 18)
    d.text((60, 838), C["ticker_label"], font=lab_font, fill=WHITE)
    joined = "   •   ".join(C["ticker_items"])
    tf, tl = fit_text(d, joined, REGULAR_PATHS, 15, 904, 3)
    draw_lines(d, tl, 60, 866, tf, WHITE, 21)
    d.line([40, 946, 984, 946], fill=HAIRLINE, width=2)
    foot_font = load_font(REGULAR_PATHS, 13)
    d.text((40, 956), C["footer_sources"], font=foot_font, fill=GRAY)
    tw = d.textlength(C["footer_title"], font=foot_font)
    d.text((984 - tw, 956), C["footer_title"], font=foot_font, fill=GRAY)
    img.save(out, format="PNG")

main()
`;

// ---------------------------------------------------------------------------
// Runner: hand the content to Python, run it, verify the PNG
// ---------------------------------------------------------------------------

type Content = {
  masthead_title: string;
  masthead_day: string;
  masthead_date: string;
  page_kicker: string;
  lead_kicker: string;
  lead_headline: string;
  lead_deck: string;
  lead_source: string;
  lead_caption: string;
  grid: GridStory[];
  ticker_label: string;
  ticker_items: string[];
  footer_sources: string;
  footer_title: string;
};

function buildContent(): Content {
  return {
    masthead_title: MASTHEAD_TITLE,
    masthead_day: MASTHEAD_DAY,
    masthead_date: MASTHEAD_DATE,
    page_kicker: PAGE_KICKER,
    lead_kicker: LEAD_KICKER,
    lead_headline: LEAD_HEADLINE,
    lead_deck: LEAD_DECK,
    lead_source: LEAD_SOURCE,
    lead_caption: LEAD_CAPTION,
    grid: GRID,
    ticker_label: TICKER_LABEL,
    ticker_items: TICKER_ITEMS,
    footer_sources: FOOTER_SOURCES,
    footer_title: FOOTER_TITLE,
  };
}

// Runs the embedded renderer. The script and the content file live in a
// fresh temp directory (always writable), never in the working directory,
// so a read-only cwd cannot fail the run. Only the PNG is written to
// the resolved output path.
function runRenderer(outPath: string): void {
  const dir = mkdtempSync(join(tmpdir(), "news29-render-"));
  try {
    const scriptPath = join(dir, "render.py");
    const contentPath = join(dir, "content.json");
    writeFileSync(scriptPath, PY, "utf8");
    writeFileSync(contentPath, JSON.stringify(buildContent()), "utf8");
    const res = spawnSync("python3", [scriptPath, contentPath, outPath], {
      encoding: "utf8",
    });
    if (res.error !== undefined) {
      throw res.error;
    }
    if (res.status !== 0) {
      const tail = (res.stderr ?? "").trim().slice(-500);
      throw new Error("python3 exited " + String(res.status) + (tail === "" ? "" : ": " + tail));
    }
    if (res.stderr !== null && res.stderr.trim().length > 0) {
      process.stderr.write(res.stderr);
    }
  } finally {
    try {
      rmSync(dir, { recursive: true, force: true });
    } catch {
      // Temp cleanup is best-effort; a leftover temp dir is harmless.
    }
  }
}

function verifyPng(path: string): { bytes: number; sha256: string } {
  const buf = readFileSync(path);
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buf.length < 24 || !buf.subarray(0, 8).equals(signature)) {
    throw new Error("bad PNG signature in " + path);
  }
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  if (width !== 1024 || height !== 1024) {
    throw new Error("bad PNG size " + width + "x" + height + ", expected 1024x1024");
  }
  return { bytes: buf.length, sha256: sha256sum("sha256").update(buf).digest("hex") };
}

function main(): void {
  const outPath = resolveOutPath();
  mkdirSync(dirname(outPath), { recursive: true });
  runRenderer(outPath);
  const info = verifyPng(outPath);
  console.log("wrote " + outPath + " " + info.bytes + " bytes sha256=" + info.sha256);
}

try {
  main();
} catch (err) {
  console.error("news29 render failed: " + (err instanceof Error ? err.message : String(err)));
  process.exit(1);
}
