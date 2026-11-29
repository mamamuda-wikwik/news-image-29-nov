# 29 November 2026 in One Image

[![make.fun](https://make.fun/badge/news-image-20261129.svg)](https://make.fun/bounty/news-image-20261129)
[![rank](https://make.fun/badge/news-image-20261129/mamamuda-wikwik/news-image-29-nov/rank.svg)](https://make.fun/bounty/news-image-20261129)
[![reward](https://make.fun/badge/news-image-20261129/mamamuda-wikwik/news-image-29-nov/reward.svg)](https://make.fun/bounty/news-image-20261129)

A broadsheet front page that sums up Sunday 29 November 2026's world news
in a single 1024×1024 image — one lead story, four more top stories, and a
"More Today" ticker. Entry for the
[make.fun bounty "Sum up 29 November's world news in one image"](https://make.fun/bounty/news-image-20261129).

![The World — Sunday 29 November 2026](entry.png)

## What's in the image

**Lead story — Netanyahu offers rival Eisenkot the PM chair first.**
Israel's prime minister proposes a unity government in which his rival
takes the premiership first, as coalition talks continue.

**Myanmar — school airstrike kills at least 30.** A village school is hit
in an airstrike, killing at least 30 people.

**Afghanistan — 10 killed, 100+ hurt in a blast at a school.** A blast at
a school in eastern Afghanistan kills 10 and injures more than 100.

**United States — 5.0 quake rattles Los Angeles.** A magnitude 5.0 quake
off California; smoke rises at the Chevron El Segundo refinery.

**Spain — votes in a pivotal general election.** Spaniards head to the
polls, with live results through the day.

**More today:** New Zealand's election ends in deadlock with an outsider
as kingmaker; hackers breach US Air Force Cloud One; US Black Friday
online spend jumps 11% to a record $13.1bn; Alcaraz powers Spain into
the Davis Cup final; Gukesh vs Sindarov draw in Game 4 of the World
Chess Championship, level 2-2; Taiwan's DPP loses the Taipei mayoral
race while the KMT retains the capital.

Sources: Reuters, BBC, NYT, The Hindu, India Today, USGS.

## How it is made

`main.ts` is the entrypoint. It carries the headlines and the page
layout, hands them to an embedded Python/PIL renderer, and verifies the
result — PNG signature, 1024×1024, and a printed sha256. The render is
fully deterministic: the same input always produces the same bytes.

```sh
node main.ts            # writes entry.png in this directory
node main.ts out.png    # writes the image to the given path
```

Requires Node 24 (it runs TypeScript directly) and Python 3 with Pillow
for the drawing step. No network access, no clock, no randomness.
