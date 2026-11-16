Repository: [TODO: https://github.com/<user>/<repo>]

# Model routing for travel planning: cost per request versus quality

Nguyễn Trần Minh Thư, Hoàng Trí Luật ([TODO: student IDs]) · CSC13114, class 23KTPM1 · topic B5. *Status: draft. Every `[TODO]` needs the measured runs; run `npm run check` before submitting.*

## 1. Question
**Does model routing reduce the average API cost per travel-planning request (USD) while maintaining response quality, compared with using a single high-performance model?**

- **Change:** model routing. A small router model labels each request, and the request goes to a small or a large model.
- **Baseline:** one large model answers every request.
- **Metrics:** average API cost per request (USD); evaluation score (% of responses with quality ≥ 8/10); average latency (ms). Also reported: p50 and p95 latency, router accuracy, run-to-run consistency.
- **“Maintaining quality”, fixed before any run:** the evaluation score is at most 5 percentage points below the baseline (`config.json`: `pass_threshold`, `non_inferiority_margin_pp`).

## 2. Setup
- **Models and prices** (standard API rates, read 14 Nov 2026 on the official pricing page, §8): small and router = Claude Haiku 5.5 at 0.10 / 0.50 USD per million input / output tokens; large = Claude Opus 5.5 at 4 / 20 USD; judge = Claude Sonnet 5.5 at 2 / 10 USD. [TODO: confirm the three model ID strings on the official model-ids page and add the date read.]
- **Machine and network:** [TODO: laptop, OS, `node --version`, city, network type]. Latency includes the network round trip from this machine.
- **Data:** 30 Vietnamese travel requests, 10 simple, 10 medium, 10 complex, labelled by hand before any run (`data/LABELING.md`). [TODO: agreement between the two labellers.]
- **Runs:** [TODO: number, at least 5]. Every raw response is in `results/run-N/raw.jsonl`.

## 3. Baseline and change
- **A:** every request goes to the large model.
- **B:** the router (small model, one call) returns simple, medium or complex; simple and medium go to the small model, complex to the large one. An invalid router output goes to the large model. Cost of B = router call + chosen model call; latency of B = router latency + chosen model latency.
- **Held fixed:** the 30 prompts, the planner system prompt, `max_tokens`, sampling settings ([TODO: state whether `temperature` was left at the default]), the judge model and prompt, the machine and network, sequential calls, no prompt caching and no batching. Only the choice of answering model differs between A and B.
- **How B is computed:** each run calls both models on every prompt and records both answers. B then takes the recorded answer the router would have chosen, so A and B are compared on the same answers. Consequence: the latency of B is the sum of two separately measured calls, not one end-to-end measurement.
- **Reference policies from the same calls:** small model only; B with medium sent to the large model; an oracle router that uses the hand labels (no router cost).

## 4. How quality is scored
Each answer ends with a JSON block (days, estimated total cost in VND, places). Score out of 10, normalised by the checks that apply to the prompt: valid format 1 point; correct number of days or minimum number of places 1 point (where the prompt asks); total within budget 2 points (where the prompt gives one); a judge model that sees only the request and the answer gives 0–2 each for constraints respected, feasibility and completeness. The **evaluation score** is the share of answers scoring ≥ 8. [TODO: hand-score about 10 answers and report how far the judge is from you.]

## 5. Results
### 5.1 Measured (from `npm run measure`, median [min–max] over [TODO: N] runs)
| Policy | Cost per request (USD) | Evaluation score (%) | Latency mean (ms) | Latency p95 (ms) |
|---|---|---|---|---|
| A: always large | [TODO] | [TODO] | [TODO] | [TODO] |
| B: routing | [TODO] | [TODO] | [TODO] | [TODO] |

[TODO: three sentences: cost saving in % and USD; evaluation-score change in percentage points against the 5-point margin; latency change in ms. Then per level (simple, medium, complex): where routing helped and where it did not. Then router accuracy against the hand labels and what a wrong decision cost.]

### 5.2 Cost model (a model, not a measurement)
`npm run simulate` computes the expected cost of A and B from prices and token counts. [TODO: re-run `npm run simulate:measured`, then replace the table below with its numbers.] With **assumed** token counts, a perfect router and Opus as the large model, the expected saving is about 62.7% for mostly simple traffic (60/25/15), 42.4% for balanced traffic and 21.6% for mostly complex traffic (15/25/60); the router adds about 0.000028 USD per request (`results/simulation/simulation.md`). A lower router accuracy raises this saving only because mistakes send complex requests to the small model, which is where quality falls, so cost alone cannot rank routers. For quality to be maintained, the small model must pass at least 82.5% of the traffic routed to it when the large model passes 90% and two thirds of traffic is routed (arithmetic from the 5-point margin).

## 6. Recommendation
[TODO: confirm each line against 5.1.]
- **Use routing when** a large share of the traffic is simple, the price gap between the two models is large, and the small model clears the pass-rate bar on the traffic routed to it.
- **Do not use it when** most requests are complex, the router’s own cost or latency removes the saving, the small model fails on medium requests, or the price gap is small.
- **Break-even we measured:** [TODO: the router cost as a share of one large-model call, and the routed share above which B is cheaper.]
- **In practice** the repository contains a small planner that routes each request and reports cost and latency (`app/server.js`). A rule-based router costs nothing per request and is an alternative to test, but it was not part of this measurement.

## 7. Limits of the measurement
- 30 prompts in one language, Vietnamese travel only, one model family; one prompt moves a rate by 3.3 points, so read the spread, not the median alone.
- The judge is a model from the same vendor as the models under test; it can be biased. [TODO: gap against hand scores.]
- B is computed from recorded answers rather than run end to end.
- Prices and model behaviour change; results hold for the prices read on the date above.
- Token counts differ by model; cost uses each call’s own recorded counts.
- Latency depends on this machine, network and time of day.
- Costs in VND inside answers are model output, not real prices.

## 8. Sources (official documentation, date read)
- Claude API pricing, https://platform.claude.com/docs/en/about-claude/pricing, read 14 Nov 2026.
- [TODO: model IDs page, date read.]
- [TODO: Messages API reference for the `usage` fields, date read.]
