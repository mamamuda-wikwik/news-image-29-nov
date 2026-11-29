// main.ts — "29 November 2026 in one image"
// A newspaper front page that sums up Sunday 29 November 2026's world
// news in a single 1024x1024 image. Run with Node 24 (type stripping):
//   node main.ts            -> writes entry.png in this directory
//   node main.ts out.png    -> writes the image to the given path
// The picture itself is drawn by an embedded Python/PIL renderer (the
// only font rasteriser on this machine); the TypeScript here owns the
// content, the layout data and the whole build, and it verifies the
// output byte for byte: PNG signature, 1024x1024 IHDR, sha256 printed.

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SIZE = 1024;
const OUT_NAME = "entry.png";

// ---------------------------------------------------------------------------
// Content — verified world headlines for Sunday 29 November 2026.
// ---------------------------------------------------------------------------

type Story = { kicker: string; head: string; deck: string };

const MASTHEAD = "THE WORLD IN ONE IMAGE";
const DATE_LINE = "SUNDAY, 29 NOVEMBER 2026";

const LEAD: Story = {
  kicker: "LEAD STORY — ISRAEL",
  head: "NETANYAHU OFFERS RIVAL EISENKOT PM CHAIR FIRST IN UNITY GOVERNMENT BID",
  deck: "The prime minister proposes a unity government in which his rival takes the premiership first, as coalition talks continue.",
};

const STORIES: Story[] = [
  {
    kicker: "MYANMAR",
    head: "MYANMAR SCHOOL AIRSTRIKE KILLS AT LEAST 30",
    deck: "A village school is hit in an airstrike, killing at least 30 people.",
  },
  {
    kicker: "AFGHANISTAN",
    head: "10 KILLED, 100+ HURT IN BLAST AT AFGHAN SCHOOL",
    deck: "A blast at a school in eastern Afghanistan kills 10 and injures more than 100.",
  },
  {
    kicker: "UNITED STATES",
    head: "5.0 QUAKE RATTLES LOS ANGELES",
    deck: "Magnitude 5.0 quake off California; smoke rises at the Chevron El Segundo refinery.",
  },
  {
    kicker: "SPAIN",
    head: "SPAIN VOTES IN PIVOTAL GENERAL ELECTION",
    deck: "Spaniards head to the polls in a general election, with live results through the day.",
  },
];

const TICKER: string[] = [
  "NZ election ends in deadlock; outsider becomes kingmaker",
  "Hackers breach US Air Force Cloud One",
  "US Black Friday online spend +11% to a record $13.1bn",
  "Davis Cup: Alcaraz powers Spain into the final",
  "World Chess Champs, Game 4: Gukesh vs Sindarov draw, 2-2",
  "Taiwan locals: DPP loses Taipei mayor, KMT keeps capital",
];

const SOURCES = "Sources: Reuters  •  BBC  •  NYT  •  The Hindu  •  India Today  •  USGS";
const TICKER_LINE = TICKER.join("   •   ");

// ---------------------------------------------------------------------------
// The renderer. Python + PIL draws the page; every word above is handed to
// it through the template below, so the picture is a pure function of the
// data in this file. No network, no clock, no randomness: the same input
// always produces the same bytes.
// ---------------------------------------------------------------------------

const RENDERER = `import sys
from PIL import Image, ImageDraw, ImageFont

W = 1024
H = 1024
INK = (20, 20, 22)
PAPER = (246, 241, 231)
RED = (158, 27, 27)
TEAL = (15, 82, 87)
GOLD = (176, 141, 60)
GREY = (96, 92, 84)
CREAM = (238, 232, 218)
FAINT = (205, 196, 176)

SERIF_B = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
SERIF = "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf"
SANS_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
SANS = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"


def font(path, size):
    return ImageFont.truetype(path, size)


def wrap(d, text, fnt, maxw):
    words = text.split()
    lines = []
    cur = ""
    for w in words:
        trial = (cur + " " + w).strip()
        if d.textlength(trial, font=fnt) <= maxw:
            cur = trial
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def para(d, x, y, lines, fnt, fill, lh):
    for ln in lines:
        d.text((x, y), ln, font=fnt, fill=fill)
        y += lh
    return y


def hline(d, x0, y, x1, w, fill):
    d.line([(x0, y), (x1, y)], fill=fill, width=w)


def globe(d, cx, cy, r):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=TEAL, width=4)
    for k in (0.45, 0.8):
        rx = int(r * k)
        d.ellipse([cx - rx, cy - r, cx + rx, cy + r], outline=TEAL, width=2)
    for k in (-0.5, 0.0, 0.5):
        yy = cy + int(r * k)
        half = int((r * r - (r * k) ** 2) ** 0.5)
        d.line([(cx - half, yy), (cx + half, yy)], fill=TEAL, width=2)
    px = cx + int(r * 0.42)
    py = cy - int(r * 0.38)
    d.ellipse([px - 9, py - 9, px + 9, py + 9], fill=RED)
    d.polygon([(px, py + 22), (px - 8, py + 8), (px + 8, py + 8)], fill=RED)
    d.text((cx - r, cy + r + 12), "THE WORLD TODAY", font=font(SANS_B, 15), fill=GREY)


def build(out_path, content_path):
    import json
    with open(content_path, encoding="utf-8") as f:
        c = json.load(f)
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    d.rectangle([14, 14, W - 15, H - 15], outline=INK, width=3)
    d.rectangle([22, 22, W - 23, H - 23], outline=GOLD, width=1)
    d.rectangle([28, 28, W - 28, 132], fill=INK)
    d.text((48, 46), c["masthead"], font=font(SERIF_B, 56), fill=PAPER)
    d.text((48, 106), c["date"], font=font(SANS, 23), fill=FAINT)
    d.rectangle([28, 132, W - 28, 138], fill=RED)
    lead = c["lead"]
    d.text((48, 154), lead["kicker"], font=font(SANS_B, 20), fill=RED)
    head_lines = wrap(d, lead["head"], font(SERIF_B, 50), 928)
    para(d, 48, 182, head_lines, font(SERIF_B, 50), INK, 56)
    deck_y = 182 + len(head_lines) * 56 + 12
    deck_lines = wrap(d, lead["deck"], font(SERIF, 24), 560)
    para(d, 48, deck_y, deck_lines, font(SERIF, 24), INK, 32)
    globe(d, 820, deck_y + 48, 58)
    hline(d, 48, 496, 976, 2, INK)
    hline(d, 48, 500, 976, 1, GOLD)
    stories = c["stories"]
    cols = [(48, 450), (526, 450)]
    rows = [514, 668]
    for i, s in enumerate(stories):
        x = cols[i % 2][0]
        w = cols[i % 2][1]
        y = rows[i // 2]
        d.text((x, y), s["kicker"], font=font(SANS_B, 18), fill=RED)
        hl = wrap(d, s["head"], font(SERIF_B, 22), w)
        hy = para(d, x, y + 26, hl, font(SERIF_B, 22), INK, 28)
        dl = wrap(d, s["deck"], font(SERIF, 17), w)
        para(d, x, hy + 6, dl, font(SERIF, 17), GREY, 23)
    d.line([(512, 514), (512, 800)], fill=GREY, width=1)
    hline(d, 48, 660, 976, 1, GREY)
    d.rectangle([28, 812, W - 28, 940], fill=TEAL)
    d.text((48, 824), "MORE TODAY", font=font(SANS_B, 19), fill=GOLD)
    tick = wrap(d, c["ticker"], font(SANS, 18), 928)
    para(d, 48, 850, tick, font(SANS, 18), CREAM, 23)
    d.text((48, 952), c["sources"], font=font(SANS, 17), fill=GREY)
    img.save(out_path)
    print("wrote " + out_path)


build(sys.argv[1], sys.argv[2])
`;

// ---------------------------------------------------------------------------
// Runner: hand the content to the renderer as JSON, run it, verify the PNG.
// ---------------------------------------------------------------------------

const CONTENT = {
  masthead: MASTHEAD,
  date: DATE_LINE,
  lead: LEAD,
  stories: STORIES,
  ticker: TICKER_LINE,
  sources: SOURCES,
};

function sha256Hex(path: string): string {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

function pngSize(path: string): { width: number; height: number } {
  const buf = readFileSync(path);
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (!buf.subarray(0, 8).equals(sig)) {
    throw new Error("not a PNG: bad signature in " + path);
  }
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  return { width, height };
}

function render(outPath: string): string {
  const dir = mkdtempSync(join(tmpdir(), "news29-"));
  const scriptPath = join(dir, "render.py");
  const contentPath = join(dir, "content.json");
  writeFileSync(scriptPath, RENDERER, "utf8");
  writeFileSync(contentPath, JSON.stringify(CONTENT), "utf8");
  const res = spawnSync("python3", [scriptPath, outPath, contentPath], {
    stdio: "inherit",
  });
  if (res.error) throw res.error;
  if (res.status !== 0) {
    throw new Error("renderer exited with status " + String(res.status));
  }
  if (!existsSync(outPath)) throw new Error("renderer produced no file");
  const { width, height } = pngSize(outPath);
  if (width !== SIZE || height !== SIZE) {
    throw new Error("bad size " + width + "x" + height + ", want 1024x1024");
  }
  return sha256Hex(outPath);
}

function main(): void {
  const outPath = process.argv[2] ?? OUT_NAME;
  const hash = render(outPath);
  const { width, height } = pngSize(outPath);
  console.log("OK " + outPath + " " + width + "x" + height + " sha256=" + hash);
}

main();

