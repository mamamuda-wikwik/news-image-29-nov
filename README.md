# 29 November 2026 in One Image

[![make.fun](https://make.fun/badge/news-image-20261129.svg)](https://make.fun/bounty/news-image-20261129)
[![rank](https://make.fun/badge/news-image-20261129/mamamuda-wikwik/news-image-29-nov/rank.svg)](https://make.fun/bounty/news-image-20261129)
[![reward](https://make.fun/badge/news-image-20261129/mamamuda-wikwik/news-image-29-nov/reward.svg)](https://make.fun/bounty/news-image-20261129)

A newspaper front page that sums up Sunday 29 November 2026's world news in a
single 1024×1024 image — one lead story, four more top stories, and an
"Also Today" ticker. Entry for the
[make.fun bounty "Sum up 29 November's world news in one image"](https://make.fun/bounty/news-image-20261129).

![The World — Sunday 29 November 2026](entry.png)

## What's in the image

**Lead story — Netanyahu offers rival Eisenkot PM chair first in unity
government bid.** Netanyahu has proposed an Israeli unity government in which
rival Gadi Eisenkot would serve as prime minister first. Coalition talks are
set for Sunday 29 November.

**More top stories:**

- **Myanmar airstrike on village school kills at least 30** — Myanmar's
  military bombed a village school, the opposition says; at least 30 people
  are dead.
- **10 killed, 100+ hurt in blast at Afghan school** — an explosion at a
  school in eastern Afghanistan kills at least 10 and injures more than 100.
- **5.0 quake rattles Los Angeles** — a 5.0-magnitude quake off the California
  coast shakes Los Angeles; smoke is spotted at Chevron's El Segundo refinery.
- **Spain votes in pivotal general election** — live results from Spain's 2026
  general election, closely watched across Europe.

**Also today:** New Zealand election ends in deadlock, outsider becomes
kingmaker; hackers breach US Air Force Cloud One platform; US Black Friday
online spend rises 11% to a record $13.1bn; Davis Cup: Alcaraz powers Spain
into the final; World Chess Championship Game 4: Gukesh vs Sindarov draw,
level 2-2; Taiwan local elections: ruling DPP loses Taipei as KMT retains the
capital.

## Files

- `entry.png` — the front page, 1024×1024, rendered with Pillow.
- `render.py` — deterministic renderer for `entry.png` (DejaVu fonts, no
  timestamps inside the image). Run `python3 render.py`.
- `main.ts` — entrypoint. Validates `entry.png` (PNG signature, IHDR
  1024×1024, chunk walk ending at IEND, under 1 MiB), copies it to the
  output directory, and writes `report.txt` with its SHA-256. Stdlib-only
  Node, deterministic: every run produces byte-identical output.
  Run `node main.ts [output-dir]`.

## Sources

Reuters, BBC, NYT, The Hindu, India Today.

## License

MIT — see [LICENSE](LICENSE).
