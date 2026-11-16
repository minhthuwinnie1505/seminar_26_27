# Model routing for travel planning: cost per request vs quality (CSC13114 seminar, topic B5)

**Question.** Does model routing reduce the average API cost per travel-planning request (USD) while maintaining response quality, compared with using a single high-performance model?

**Metrics.** Average API cost per request (USD); evaluation score (% of responses that pass the quality threshold); average latency (ms). "Maintaining quality" is defined in advance as: the evaluation score is no more than 5 percentage points below the single-model baseline (`config.json`).

Everything here is in English as the brief requires. Read `REPORT.md` for the study; this file only gets you from a fresh clone to the numbers.

## Requirements
- Node.js 18 or newer (uses the built-in `fetch`). **No `npm install` is needed: there are zero dependencies.**
- For re-running the measurement from the recorded logs: nothing else, no API key, no cost.
- Only for collecting new data (live mode): an Anthropic API key and some credit.

## 1. Re-run the measurement without a key (replay, free)
```bash
git clone <REPOSITORY-URL>
cd <repo>
node --version        # must print v18 or higher
npm run measure
```
`npm run measure` reads every raw API response in `results/run-1 … run-5/raw.jsonl`, recomputes cost from the recorded token counts and the prices in `config.json`, scores quality, and prints the tables. It also writes `results/summary.json` and `results/summary.md`. The numbers it prints are the numbers in `REPORT.md` and on the slides; it is deterministic, so replaying twice gives identical output.

## 2. Collect fresh data (live, costs money)
```bash
export ANTHROPIC_API_KEY=sk-ant-...      # never commit this
npm run measure:live                     # = collect (5 runs) then analyze
```
- Each run calls, for each of the 30 prompts: the small model, the large model, the router, and the judge twice (once per answer). Calls are sequential on purpose so concurrency does not distort latency.
- Spending is capped by `budget_usd_cap` in `config.json` (default 8 USD, counted against everything already in `results/`). The collector refuses to continue past the cap.
- Re-running is safe: records already on disk are skipped, so you are never charged twice for the same call. To start over, delete `results/run-*`.
- Live runs vary (model output is not deterministic), so a live re-run lands within the **spread** reported in `REPORT.md`, not on identical numbers. Replay is the exact check.

## 2b. Cost model and break-even analysis (no key, no cost)
```bash
npm run simulate             # uses ASSUMED token counts; output is a model, not a measurement
npm run simulate:measured    # after live runs: uses the MEASURED mean tokens from results/
```
Writes `results/simulation/simulation.md` and `.csv`. It shows how the saving depends on traffic mix and router accuracy, and the pass rate the small model must reach for quality to be "maintained". It never replaces the measurement in section 1.

## 2c. The routed travel planner as an application
```bash
npm run app:demo             # no key: canned answers, rule-based router, cost 0
ANTHROPIC_API_KEY=... npm run app   # live: LLM router, real answers, running cost and an estimate of the cost if always large
```
Open http://127.0.0.1:3000. It shows, for each request, the detected level, the model chosen, the cost and the latency. The "if always large" figure is an estimate (same tokens priced at the large model), not a measurement.

## 3. Self-test (no key, no cost)
```bash
npm test
```
Runs the scoring unit checks and the whole collect→analyze pipeline against a **fake** provider written to a temp folder. These numbers are meaningless and never go in `results/`.

## What is where
| Path | What |
|---|---|
| `config.json` | Models, prices (with the date and URL they were read), number of runs, spend cap, routing policy |
| `data/prompts.json` | The 30 requests (10 simple, 10 medium, 10 complex) with hand labels and machine-checkable constraints |
| `data/LABELING.md` | How the complexity labels were assigned |
| `src/collect.js` | Live collection, appends raw responses |
| `src/analyze.js` | Replay: recompute every number from the raw logs |
| `src/simulate.js` | Cost model and break-even analysis (model, not measurement) |
| `app/server.js` | The routed travel planner (live or demo mode) |
| `scripts/check-submission.js` | `npm run check`: pre-submission checklist |
| `src/prompts.js` | The system prompts, identical for every model and run |
| `results/run-N/raw.jsonl` | One line per API call: model, tokens, latency, full response text |
| `results/summary.{json,md}` | Output of `npm run measure` |
