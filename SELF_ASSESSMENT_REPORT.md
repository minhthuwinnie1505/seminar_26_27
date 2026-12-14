
# Self-assessment

**Team:** Nguyễn Trần Minh Thư (22127403), Hoàng Trí Luật (22127253)  
**Repository:** https://github.com/minhthuwinnie1505/seminar_26_27

Marks are claimed against the seminar rubric. Each row points to repository evidence; criterion 4 also points to sections of the recording.

| # | Criterion | Max | Marks claimed | Evidence |
|---|---|---:|---:|---|
| 1 | The question and the baseline | 15 | 14 | `REPORT.md`, sections 1 and 3: the question names model routing and average API cost per request (USD); Always Large is the baseline; the held-fixed variables are stated. Not 15: Policy B is computed from recorded calls rather than collected as a separate live pipeline. |
| 2 | The measurement re-runs | 30 | 26 | `README.md`; `results/run-1/` to `results/run-5/`; `results/summary.md`. `npm run measure` replays raw outputs without an API key and reports median and [min–max] across five runs. Not full marks: the recorded experiment is based on 30 prompts; hardware and network details were not recorded. |
| 3 | Findings and recommendation | 20 | 17 | `REPORT.md`, sections 5–7 and slides 6–9: cost, pass rate, quality and latency are compared; the report explains when routing is useful and when not to use it, and states limitations and factors that could change the result. Not full marks: only 30 prompts and five runs; travel facts were not independently fact-checked. |
| 4 | The talk | 15 | 12 | `TALK.md` and the public YouTube recording. Duration is 07:54 (within the 08:00 limit). The recording opens with the question (00:00), shows the measurement/demo (about 02:30), presents the headline result with unit and spread (about 03:40), covers limitations (about 06:10), and ends with the recommendation (about 06:30). Speaker allocation is documented in `TALK.md`. |
| 5 | Sources and facts | 10 | 9 | `REPORT.md`, References; `config.json`, `prices_source`; slides 2–3. The model identifiers and Groq prices are tied to provider documentation and read dates. Not 10: the motivation slide also relies on published survey sources, and not every external survey claim is reproduced in the report's reference list. |
| 6 | AI-LOG.md | 10 | 9 | `AI-LOG.md`: identifies the AI tool and its uses; includes substantive Changed and Rejected entries and three examples of assistant errors with how the team detected and corrected them. |
| | **Total** | **100** | **87** | |

## What we did not manage

- We did not independently fact-check the destinations, prices, opening hours or travel times in generated travel plans; the judge evaluates constraints, feasibility and completeness, not factual truth.
- The experiment uses 30 Vietnamese prompts, five runs, one provider (Groq) and one model family.
- Hardware details and network conditions were not recorded, limiting latency reproducibility.
- Policy B was computed from recorded model responses rather than collected as a separate live pipeline.
- The LLM judge may be biased or inconsistent.
- The cost simulation is a model based on measured token counts; it does not model response quality.

**Claimed total: 87/100**  
**Suggested ZIP filename (IDs in ascending order):** `22127253-22127403_87.zip`

The claimed total is the team's self-assessment before any separate red-team deadline penalty in the seminar brief. Confirm the team's red-team issue status and deadline before final submission.

## Overall reflection

The project demonstrates that model routing can reduce the cost per request while maintaining a comparable pass rate within the tested dataset. However, the results are limited by the small evaluation set, the use of a single provider and model family, and the offline computation of Policy B. Further work should include a larger prompt set, independent fact-checking, additional providers and model families, and a live implementation of the routing policy.
