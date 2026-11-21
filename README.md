# Model Routing for Travel Planning: Cost per Request vs Quality

**Course:** CSC13114 Seminar  
**Topic:** B5 – Model Routing

## 1. Introduction

Large language models (LLMs) can generate useful travel plans, but using a high-performance model for every request may be unnecessarily expensive. Some requests are straightforward, such as listing tourist attractions, while others involve multiple constraints, including budgets, accessibility, dietary requirements, and the needs of different travellers.

Model routing offers a potential solution. Instead of sending every request to the same model, a routing component first estimates the complexity of the request and selects a suitable model. Simple requests can be handled by a smaller model, while more demanding requests can be assigned to a larger model.

This study evaluates whether model routing can reduce the estimated API cost of AI travel planning while maintaining response quality compared with using a high-performance model for every request.

## 2. Research Question and Hypothesis

**Research question:**

Does model routing reduce the average API cost per travel-planning request (USD) while maintaining response quality, compared with using a single high-performance model?

The study compares two primary approaches:

- **Baseline – Always Large:** Every travel-planning request is sent directly to the Large model.
- **Proposed approach – Model Routing:** A Router classifies each request and selects either the Small or Large model.

The hypotheses are:

- **H1:** Model Routing reduces the average estimated API cost per request compared with Always Large.
- **H2:** Model Routing maintains response quality within the predefined non-inferiority margin.

Quality is considered maintained when the evaluation pass rate of Model Routing is no more than 5 percentage points below the Always Large baseline. The margin is configured in `config.json`.

## 3. Experimental Methodology

### 3.1 Models and Provider

The experiment uses the Groq API with the following models:

| Component | Model |
|---|---|
| Small generation model | `openai/gpt-oss-20b` |
| Large generation model | `openai/gpt-oss-120b` |
| Router | `openai/gpt-oss-20b` |
| Judge | `openai/gpt-oss-120b` |

The Small model is used for less complex requests. The Large model is used for complex requests and serves as the baseline generation model.

### 3.2 Dataset

The dataset contains 30 travel-planning prompts, divided into three complexity levels:

| Complexity | Number of prompts | Description |
|---|---:|---|
| Simple | 10 | Requests for straightforward travel suggestions |
| Medium | 10 | Multi-day itineraries with relatively clear constraints, such as a budget |
| Complex | 10 | Requests involving multiple interacting constraints, such as accessibility, health, dietary requirements, or different traveller needs |
| **Total** | **30** | |

Each prompt has a manually assigned complexity label and machine-checkable constraints. The same prompts are used to evaluate both approaches, enabling a paired comparison.

### 3.3 Routing Policy

The predefined routing policy is:

| Ground-truth complexity | Selected model |
|---|---|
| Simple | Small |
| Medium | Small |
| Complex | Large |

The Router independently predicts the complexity level. Its prediction determines which generation model is selected. Invalid router outputs are handled by falling back to the Large model.

The experiment also calculates additional reference policies, including Always Small, an alternative policy that sends Medium requests to Large, and an Oracle policy based on the manually assigned complexity labels. These are secondary comparisons; the main research comparison remains Model Routing versus Always Large.

### 3.4 Experimental Runs

The experiment is configured for five runs. In each run, every prompt receives:

1. One generation from the Small model.
2. One generation from the Large model.
3. One routing decision.
4. One Judge evaluation of the Small model's answer.
5. One Judge evaluation of the Large model's answer.

This produces:

- 30 prompts × 5 runs = 150 prompt-run pairs.
- 150 Small generations.
- 150 Large generations.
- 150 Router calls.
- 300 Judge calls.
- **750 expected API calls in total.**

Calls are executed sequentially to avoid concurrency affecting latency measurements.

Both primary approaches are evaluated using the same prompt set and corresponding generation outputs within each run.

## 4. Evaluation Metrics

### 4.1 Estimated API Cost per Request

API cost is calculated from recorded input and output token counts using the configured model prices:

`Cost = (Input tokens × Input price + Output tokens × Output price) / 1,000,000`

The configured prices are:

| Model | Input price per 1M tokens | Output price per 1M tokens |
|---|---:|---:|
| GPT-OSS-20B | $0.075 | $0.30 |
| GPT-OSS-120B | $0.15 | $0.60 |

The prices are based on the published Groq pricing information recorded in `config.json`, dated 16 November 2026.

For Always Large, the policy cost includes the Large generation call. For Model Routing, it includes the Router call and the selected generation call.

Judge calls are excluded from policy cost per request because they are evaluation overhead rather than part of the travel-planning inference policy. Their cost is reported separately as experimental overhead.

These figures represent estimated costs using the configured Developer Plan rates. Actual charges may differ, and eligible Free Plan usage within applicable limits may incur no API charge.

### 4.2 Evaluation Score

Response quality is evaluated using a combination of programmatic checks and an LLM-based Judge.

Programmatic checks examine response structure and applicable prompt constraints, including the requested number of days, minimum number of places, and budget.

The Judge evaluates three criteria, each scored from 0 to 2:

- **Constraint satisfaction:** Whether the response respects the user's requirements.
- **Feasibility:** Whether the itinerary and estimated costs are reasonable.
- **Completeness:** Whether the response provides sufficient information for the requested trip.

The combined score is normalized to a scale of 0–10.

A response passes when its evaluation score is at least **8/10**.

The evaluation pass rate is the percentage of responses that reach this threshold.

### 4.3 Latency

Latency is measured in milliseconds for API calls.

For Always Large, policy latency is the Large generation latency. For Model Routing, policy latency includes both the Router call and the selected generation call.

Judge latency is excluded from policy latency because the Judge is not part of the user-facing inference process.

### 4.4 Quality Maintenance Criterion

Model Routing is considered to maintain quality if:

**Routing pass rate − Always Large pass rate ≥ −5 percentage points.**

The comparison is calculated for each run, then summarized across the five runs. The median difference is used for the descriptive decision rule.

## 5. Implementation

The project is implemented in Node.js and uses the Groq API for live model calls.

The main components are:

- `config.json`: Provider, model identifiers, prices, evaluation threshold, routing policy, run count, and budget cap.
- `data/prompts.json`: The 30 travel-planning prompts and their evaluation constraints.
- `src/prompts.js`: Shared system prompts for the Planner, Router, and Judge.
- `src/providers.js`: Provider integration and API request handling.
- `src/collect.js`: Sequential data collection and raw response storage.
- `src/analyze.js`: Recalculation of costs, quality scores, latency, and policy comparisons from recorded data.
- `src/cli.js`: Command-line interface for estimation, collection, and analysis.

Raw API responses and token usage are stored in JSONL files under `results/run-N/`. The analysis can be replayed from these records without making additional API calls.

The configured experimental spending cap is **USD 8**. The collector checks recorded spending before making further calls and saves successful responses to support resuming an interrupted experiment.

## 6. Results

**Experimental status:** Live data collection and final analysis have not yet been completed.

The automated test suite has been executed using a fake provider. This verifies that the collection and analysis pipeline can run, but the resulting values do not represent actual model performance and are not used as research findings.

The final results will report:

- Average estimated API cost per request.
- Evaluation pass rate.
- Average latency.
- Cost savings of Model Routing relative to Always Large.
- Pass-rate difference in percentage points.
- Results by prompt complexity.
- Variation across the five runs.

No conclusion about cost savings or quality maintenance is made until the real Groq experiment has been completed.

## 7. Discussion and Limitations

The experiment is designed to compare the cost-quality trade-off under a controlled set of travel-planning requests. Using the same prompts and corresponding model generations allows the two primary policies to be compared consistently.

However, several limitations should be considered:

1. **Limited dataset:** Thirty prompts may not represent the full diversity of real-world travel-planning requests.
2. **Model variability:** LLM outputs may vary between runs, even when the same prompt and model are used.
3. **Judge limitations:** The LLM-based Judge may introduce subjective or inconsistent evaluations.
4. **Factual accuracy:** The current evaluation rubric focuses on constraints, feasibility, and completeness. It does not independently verify every attraction, business, price, or travel detail against external sources.
5. **Estimated costs:** The cost comparison uses configured published rates rather than necessarily reflecting the user's actual billing.
6. **Routing errors:** Incorrect complexity predictions can lead to unsuitable model selection.
7. **Statistical scope:** Five runs provide a limited basis for assessing variability. The reported median and minimum–maximum spread are descriptive statistics, not confidence intervals.

These limitations should be considered when interpreting the final findings.

## 8. Conclusion

This study investigates whether model routing can make AI-powered travel planning more cost-efficient without substantially reducing response quality.

It compares a routing-based approach with an Always Large baseline using 30 prompts across three complexity levels and five experimental runs.

The final conclusion will be based on actual Groq API measurements and the predefined quality-maintenance criterion. Until those measurements are available, the study's hypotheses remain unconfirmed.

## 9. Reproducibility

The project provides a command-line pipeline for collecting, testing, and analyzing experimental data.

- `npm test`: Runs automated tests using a fake provider. No live API calls are required.
- `npm run estimate`: Displays the configured experimental workload and budget.
- `npm run measure`: Reanalyzes previously collected raw records without making API calls.
- `npm run measure:live`: Collects live data and then analyzes the results.
- `npm run simulate`: Runs a cost model using assumed token counts.
- `npm run simulate:measured`: Uses measured token counts after live data collection.

A Groq API key is required only for live data collection. It must be kept private and must not be committed to the repository.