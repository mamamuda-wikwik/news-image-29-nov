// main.ts — validate entry.png and copy it to the output directory.
//
// Stdlib-only Node, no dependencies. Deterministic: every run produces
// byte-identical output (the PNG copy is verbatim, report.txt has no
// timestamps or random data).
//
// Usage:
//   node main.ts [output-dir]
//   MAKEFUN_OUTPUT_DIR=out node main.ts
// Default output directory is ./output next to this file.

import { createHash } from "node:crypto";
import {
  copyFileSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)));
const ENTRY = join(ROOT, "entry.png");
const MAX_BYTES = 1024 * 1024; // 1 MiB

function fail(msg: string): never {
  throw new Error("entry.png validation failed: " + msg);
}

function u32be(buf: Buffer, off: number): number {
  return buf.readUInt32BE(off);
}

// Check the PNG signature, the IHDR dimensions, and walk every chunk
// until IEND (rejecting trailing bytes). Returns the image dimensions.
function validatePng(buf: Buffer): { width: number; height: number } {
  const SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buf.length < 8 || !buf.subarray(0, 8).equals(SIG)) {
    fail("bad PNG signature");
  }
  if (buf.length > MAX_BYTES) {
    fail("file is larger than 1 MiB");
  }
  if (buf.length < 33) {
    fail("file too short to contain IHDR");
  }
  const ihdrLen = u32be(buf, 8);
  const ihdrType = buf.toString("ascii", 12, 16);
  if (ihdrType !== "IHDR" || ihdrLen !== 13) {
    fail("first chunk is not IHDR");
  }
  const width = u32be(buf, 16);
  const height = u32be(buf, 20);
  if (width !== 1024 || height !== 1024) {
    fail(`dimensions are ${width}x${height}, expected 1024x1024`);
  }
  let off = 8;
  let sawIEND = false;
  while (off + 8 <= buf.length) {
    const len = u32be(buf, off);
    const type = buf.toString("ascii", off + 4, off + 8);
    const next = off + 8 + len + 4;
    if (next > buf.length) {
      fail(`chunk ${type} overruns the end of the file`);
    }
    if (type === "IEND") {
      if (len !== 0) {
        fail("IEND chunk has a non-zero length");
      }
      if (next !== buf.length) {
        fail("trailing bytes after IEND");
      }
      sawIEND = true;
      break;
    }
    off = next;
  }
  if (!sawIEND) {
    fail("no IEND chunk found");
  }
  return { width, height };
}

function main(): void {
  const outDir = resolve(
    process.argv[2] ?? process.env.MAKEFUN_OUTPUT_DIR ?? "output",
  );
  const buf = readFileSync(ENTRY);
  const { width, height } = validatePng(buf);
  const sha256 = createHash("sha256").update(buf).digest("hex");

  mkdirSync(outDir, { recursive: true });
  copyFileSync(ENTRY, join(outDir, "entry.png"));

  const report = [
    "29 November 2026 — world news in one image",
    `entry.png: ${width}x${height}`,
    `bytes: ${buf.length}`,
    `sha256: ${sha256}`,
    "validation: PNG signature OK, IHDR 1024x1024, chunk walk ends at IEND, under 1 MiB",
  ].join("\n") + "\n";
  writeFileSync(join(outDir, "report.txt"), report, "utf8");
  console.log(report);
}

main();
