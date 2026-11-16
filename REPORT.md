Repository: TODO https://github.com/<user>/<repo>

# Can routing make a travel planner cheaper without making it worse?

*Team: TODO student IDs. Maximum three pages: delete this line and keep to the limit when you fill in the TODOs.*

## 1. Question
Does model routing reduce the average API cost per travel-planning request (USD) while maintaining response quality, compared with using a single high-performance model?

- **Change:** model routing (a small router model sends each request to a small or a large model).
- **Baseline:** one high-performance model answers every request.
- **Metrics:** average API cost per request (USD); evaluation score (% of responses with quality >= 8/10); average latency (ms). Also reported: p50/p95 latency, router accuracy, run-to-run consistency.
- **"Maintaining quality", defined before any run:** evaluation score no more than 5 percentage points below the baseline (`config.json`: `pass_threshold`, `non_inferiority_margin_pp`).

## 2. Setup
- **Models and prices** (standard API rates, read on 2026-11-14 from https://platform.claude.com/docs/en/about-claude/pricing): small = Claude Haiku 5.5 at 0.10 USD / 0.50 USD per million input / output tokens (prompts up to 100,000 tokens); large = Claude Opus 5.5 at 4 / 20 USD; judge = Claude Sonnet 5.5 at 2 / 10 USD. The router is the small model.
- TODO: confirm the three model ID strings in `config.json` against https://platform.claude.com/docs/en/about-claude/models/model-ids-and-versions and write the date you read it.
- **Machine and network:** TODO (laptop model, OS, Node version from `node --version`, city, network type). Latency includes the network round trip from this machine.
- **Data:** 30 Vietnamese travel requests, 10 simple / 10 medium / 10 complex, hand-labelled before any run (`data/LABELING.md`).
- **Runs:** TODO number (at least 5). All raw responses are in `results/`.

## 3. Baseline and the change
- **Baseline A:** every request goes to the large model.
- **Change B:** the router (small model, one call) labels the request simple / medium / complex; simple and medium go to the small model, complex to the large model. Cost of B = router call + chosen model call; latency of B = router latency + chosen model latency.
- **Held fixed:** the 30 prompts, the planner system prompt, `max_tokens`, sampling parameters (TODO: state whether `temperature` was left at the API default), the judge prompt and judge model, the machine, the network, sequential calls, and no prompt caching or batching. The only difference between A and B is who answers each request.
- **How B is computed:** every run calls both models on every prompt and records both answers; policy B then selects the recorded answer the router would have chosen. A and B therefore see the very same answers (no luck from a different sample). Consequence: B's latency is the sum of two separately measured calls, not one measured end to end.
- **Extra reference policies** (all from the same recorded calls): `S_small_only`, `B_medium_to_large` (medium also goes to the large model) and `Oracle_perfect_router` (uses the hand label, no router cost).

## 4. Quality score and evaluation score
Each response gets a quality score out of 10; the **evaluation score** is the % of responses scoring at least 8/10. The quality score is out of 10, normalised by the checks that apply to a prompt. Machine-checked (from a JSON block at the end of each answer): valid format 1 point; correct number of days or minimum number of places 1 point (where the prompt asks); total cost within budget 2 points (where the prompt gives one). Judged by a third model that sees only the request and the answer: constraints respected 0–2, feasibility 0–2, completeness 0–2. TODO: hand-score N answers yourselves and report how far the judge is from you.

## 5. Results
TODO: paste the tables printed by `npm run measure` (copy from `results/summary.md`), with units and the median [min–max] across runs. Then state in two or three sentences:
- what changed and by how much (cost saving %, quality delta in points, latency delta in ms);
- per level (simple / medium / complex): where routing helped and where it did not;
- router accuracy against the hand labels, and what a wrong decision cost.

*Every number in this report and in the slides must appear in `results/`. If you round, say so.*

### 5b. Break-even analysis (a model, not a measurement)
TODO: after the live runs, run `npm run simulate:measured` and quote from `results/simulation/simulation.md`: the router's cost relative to one large-model call, how the saving changes with traffic mix, and the pass rate the small model must reach on routed traffic. Say clearly that these are computed from measured tokens and published prices, not observed outcomes. Warn that a lower router accuracy raises the cost saving only by sending complex requests to the small model.

## 6. Recommendation
TODO. Include when **not** to use routing: for example when the router's own cost and latency eat the saving, when most traffic is complex, when a quality drop on medium requests is unacceptable, or when the price gap between the two models is small. State the break-even you measured, not one you assume.

## 7. Limits of the measurement
TODO, in your own words. Candidates that apply to this design:
- 30 prompts, one language, Vietnamese travel only, one provider family.
- The judge is a model; it can be biased and it is from the same vendor as the two models under test.
- B is computed from recorded answers, not run end to end.
- Prices and model behaviour change; results are valid for the prices read on the date above.
- Newer tokenizers produce more tokens for the same text, so token counts differ between models; cost uses each model's own recorded token counts.
- Latency depends on this machine, network and time of day.
- Estimated costs in VND inside answers are model output, not real prices.

## 8. Sources (official documentation only, with the date read)
- Claude API pricing, https://platform.claude.com/docs/en/about-claude/pricing, read 2026-11-14.
- TODO: model IDs page, read DATE.
- TODO: Messages API reference (usage fields), https://platform.claude.com/docs/en/api/messages/create, read DATE.
