# 29 November 2026 in one image

[![news-image-20261129](https://make.fun/badge/news-image-20261129.svg)](https://make.fun/bounty/news-image-20261129)
[![rank](https://make.fun/badge/news-image-20261129/mamamuda-wikwik/news-image-29-nov/rank.svg)](https://make.fun/bounty/news-image-20261129)
[![reward](https://make.fun/badge/news-image-20261129/mamamuda-wikwik/news-image-29-nov/reward.svg)](https://make.fun/bounty/news-image-20261129)

A broadsheet front page that sums up 29 November 2026's world news in a
single 1024×1024 image: Netanyahu's unity-government offer to Eisenkot
leads, with a Myanmar school airstrike, a deadly blast at an Afghan
school, a 5.0 quake off Los Angeles and Spain's pivotal general election
in the grid below, plus a "More Today" ticker of the day's other stories.

## Run it

```sh
node main.ts entry.png
```

With no argument the program writes `entry.png` to `$MAKEFUN_OUTPUT_DIR`
when that variable is set (that is where the grader collects it), to
`/output` when that directory exists and is writable, and to the current
directory otherwise. Running it with no arguments from any working
directory is safe: the renderer script lives in the OS temp directory
and nothing is written next to the program except the PNG itself.

## Requirements

- Node.js 22.18 or later (the entrypoint is TypeScript, run with type
  stripping: `node --experimental-strip-types main.ts`)
- Python 3 with Pillow (`pip install pillow`)

## How it works

`main.ts` owns the headlines and the layout data and embeds a Python/PIL
renderer. On every run it writes the renderer to a fresh temp directory,
runs it, then verifies the PNG itself: signature, 1024×1024 dimensions
and SHA-256. The render is deterministic — repeated runs produce a
byte-identical `entry.png`.

## Sources

Reuters, BBC, NYT, The Hindu, India Today — headlines verified live on
29 November 2026.

## Files

- `main.ts` — entrypoint: headlines, layout data, embedded renderer,
  output-path resolution and PNG verification
- `entry.png` — the rendered front page (1024×1024)
- `LICENSE` — MIT

Built with [make.fun](https://make.fun) — referral code `tdgxqn9n`.
