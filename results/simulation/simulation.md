# Cost model: routing vs always-large

> **This is a model, not a measurement.** It shows what the formulas imply for given prices and token counts. Quality is NOT modelled here; see the required-pass-rate table. Real conclusions come from `npm run measure`.

Token source: **ASSUMED token counts (placeholders, not measured)**
Prices read 2026-11-14 (https://platform.claude.com/docs/en/about-claude/pricing).

## Assumed or measured tokens per call (in / out)

| Role | simple | medium | complex |
|---|---|---|---|
| small | 250 / 500 | 280 / 1300 | 320 / 2400 |
| large | 250 / 500 | 280 / 1300 | 320 / 2400 |
| router | 230 / 10 (per request) | | |

## Large model = claude-opus-5-5

Router call costs 0.0000280 USD per request. Cost per request for "always large" by level: simple 0.01100, medium 0.02712, complex 0.04928 USD. Small model: simple 0.00028, medium 0.00068, complex 0.00123 USD.

| Traffic mix | Router accuracy | Complex requests sent to small model (quality risk) | A: always large (USD) | B: routing (USD) | Saving (%) |
|---|---|---|---|---|---|
| balanced (1/3 each, like the test set) | 100% | 0% | 0.02913 | 0.01677 | 42.4 |
| balanced (1/3 each, like the test set) | 90% | 10% | 0.02913 | 0.01579 | 45.8 |
| balanced (1/3 each, like the test set) | 80% | 20% | 0.02913 | 0.01481 | 49.2 |
| balanced (1/3 each, like the test set) | 60% | 40% | 0.02913 | 0.01284 | 55.9 |
| mostly simple (60/25/15) | 100% | 0% | 0.02077 | 0.00775 | 62.7 |
| mostly simple (60/25/15) | 90% | 10% | 0.02077 | 0.00769 | 63.0 |
| mostly simple (60/25/15) | 80% | 20% | 0.02077 | 0.00762 | 63.3 |
| mostly simple (60/25/15) | 60% | 40% | 0.02077 | 0.00748 | 64.0 |
| mostly complex (15/25/60) | 100% | 0% | 0.03800 | 0.02981 | 21.6 |
| mostly complex (15/25/60) | 90% | 10% | 0.03800 | 0.02733 | 28.1 |
| mostly complex (15/25/60) | 80% | 20% | 0.03800 | 0.02486 | 34.6 |
| mostly complex (15/25/60) | 60% | 40% | 0.03800 | 0.01992 | 47.6 |

**Warning:** the saving rises as router accuracy falls only because mistakes send complex requests to the small model, which is exactly where quality drops. Cost alone cannot rank routers; always read it next to the evaluation score.

## Large model = claude-sonnet-5-5

Router call costs 0.0000280 USD per request. Cost per request for "always large" by level: simple 0.00550, medium 0.01356, complex 0.02464 USD. Small model: simple 0.00028, medium 0.00068, complex 0.00123 USD.

| Traffic mix | Router accuracy | Complex requests sent to small model (quality risk) | A: always large (USD) | B: routing (USD) | Saving (%) |
|---|---|---|---|---|---|
| balanced (1/3 each, like the test set) | 100% | 0% | 0.01457 | 0.00856 | 41.2 |
| balanced (1/3 each, like the test set) | 90% | 10% | 0.01457 | 0.00808 | 44.5 |
| balanced (1/3 each, like the test set) | 80% | 20% | 0.01457 | 0.00760 | 47.8 |
| balanced (1/3 each, like the test set) | 60% | 40% | 0.01457 | 0.00665 | 54.4 |
| mostly simple (60/25/15) | 100% | 0% | 0.01039 | 0.00406 | 60.9 |
| mostly simple (60/25/15) | 90% | 10% | 0.01039 | 0.00403 | 61.2 |
| mostly simple (60/25/15) | 80% | 20% | 0.01039 | 0.00399 | 61.6 |
| mostly simple (60/25/15) | 60% | 40% | 0.01039 | 0.00393 | 62.2 |
| mostly complex (15/25/60) | 100% | 0% | 0.01900 | 0.01502 | 20.9 |
| mostly complex (15/25/60) | 90% | 10% | 0.01900 | 0.01382 | 27.3 |
| mostly complex (15/25/60) | 80% | 20% | 0.01900 | 0.01261 | 33.6 |
| mostly complex (15/25/60) | 60% | 40% | 0.01900 | 0.01021 | 46.3 |

**Warning:** the saving rises as router accuracy falls only because mistakes send complex requests to the small model, which is exactly where quality drops. Cost alone cannot rank routers; always read it next to the evaluation score.

## What the small model must achieve on routed traffic to keep quality (arithmetic, no data)

Quality is maintained if the overall evaluation score is at most 5 percentage points below the baseline: share_routed x (p_large - p_small) <= 0.05. Required p_small on routed traffic, as a function of the large model's pass rate and the share of traffic routed to the small model (assuming a perfect router):

| p_large | routed share 33% | routed share 50% | routed share 67% |
|---|---|---|---|
| 100% | 85.0% | 90.0% | 92.5% |
| 95% | 80.0% | 85.0% | 87.5% |
| 90% | 75.0% | 80.0% | 82.5% |
| 80% | 65.0% | 70.0% | 72.5% |

Read: if the large model passes 90% of requests and two thirds of traffic goes to the small model, the small model must pass at least 82.5% of that traffic, or routing fails the quality criterion even though it is cheaper.
