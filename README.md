# Apakah semua air sama?

[![make.fun · u-coral-stork-91-apakah-semua-air-sama-09b3382a](https://make.fun/badge/u-coral-stork-91-apakah-semua-air-sama-09b3382a.svg)](https://make.fun/bounty/u-coral-stork-91-apakah-semua-air-sama-09b3382a?utm_source=github&utm_medium=readme&utm_campaign=u-coral-stork-91-apakah-semua-air-sama-09b3382a)
[![rank](https://make.fun/badge/u-coral-stork-91-apakah-semua-air-sama-09b3382a/95xp4qk8y5-code/u-coral-stork-91-apakah-semua-air-sama-09b3382a/rank.svg)](https://make.fun/bounty/u-coral-stork-91-apakah-semua-air-sama-09b3382a/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-coral-stork-91-apakah-semua-air-sama-09b3382a)
[![reward](https://make.fun/badge/u-coral-stork-91-apakah-semua-air-sama-09b3382a/95xp4qk8y5-code/u-coral-stork-91-apakah-semua-air-sama-09b3382a/reward.svg)](https://make.fun/bounty/u-coral-stork-91-apakah-semua-air-sama-09b3382a?utm_source=github&utm_medium=readme&utm_campaign=u-coral-stork-91-apakah-semua-air-sama-09b3382a)

Zero-dependency Node 22 TypeScript entry for the [make.fun competition `u-coral-stork-91-apakah-semua-air-sama-09b3382a`](https://make.fun/bounty/u-coral-stork-91-apakah-semua-air-sama-09b3382a?utm_source=github&utm_medium=readme&utm_campaign=u-coral-stork-91-apakah-semua-air-sama-09b3382a) (**Apakah semua air sama?**).

## Overview

`main.ts` evaluates a curated slate of original Indonesian comedy one-liners in a deterministic pairwise tournament ordered by the judge's five criteria (on-subject answer + reason, wit, sharpness, clarity, originality), validates every candidate against the strict competition gate (1–140 UTF-8 characters and bytes, single plain-text line, no URLs, markdown, or control characters), and writes the winning line to `${MAKEFUN_OUTPUT_DIR:-/output}/entry.txt` with read-back verification.

## Usage

Inspect candidate rankings and run validator self-tests:

```bash
node main.ts --inspect
```

Write the verified output file locally:

```bash
MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
cat /tmp/out/entry.txt
```

## License

[MIT](./LICENSE)
