
Repository: https://github.com/ntmthu22/seminar_26_27

# Model Routing for Travel Planning: Cost per Request vs. Quality

**Course:** Phát triển ứng dụng web nâng cao  
**Instructor:** TS Nguyễn Huy Khánh  
**Authors and student IDs:**
- Nguyễn Trần Minh Thư — 22127403
- Hoàng Trí Luật — 22127253

**Date:** 21 November 2026

## Abstract

This project investigates whether model routing can reduce the API cost of travel-planning requests while maintaining response quality. We compare two main policies: an Always Large baseline, which sends every request to a large language model, and a Model Routing policy, which uses a router to select either a small or a large model according to request complexity.

The experiment uses 30 travel-planning prompts divided into three complexity levels: simple, medium, and complex. Each prompt is evaluated across five runs using Groq-hosted GPT-OSS models. Response quality is assessed using a separate large-model judge.

The results show that Model Routing reduces median estimated API cost per request by 11.2% compared with Always Large. Its median pass rate is 3.3 percentage points lower, remaining within the predefined non-inferiority margin of 5 percentage points. However, routing introduces additional latency. These findings suggest that model routing can provide a cost-quality trade-off for travel-planning applications, although its benefits depend on request complexity and routing overhead.

## 1. Introduction

Large language models can produce useful travel plans, but using a high-performance model for every request may increase operating costs. Not all travel-planning requests require the same level of reasoning. For example, suggesting a few attractions is generally simpler than creating a multi-day itinerary under a strict budget with transportation and personal constraints.

Model routing addresses this problem by assigning requests to different models based on their complexity. A smaller model can handle simpler requests, while a larger model is reserved for requests that require more detailed reasoning.

This project evaluates whether such a strategy can reduce estimated API costs without causing an unacceptable decline in response quality.

**Research question:**

Does model routing reduce the average API cost per travel-planning request while maintaining response quality compared with always using a high-performance model?

The project focuses on three objectives:

1. Compare the estimated API cost of different model-selection policies.
2. Evaluate response quality using consistent criteria.
3. Analyze the trade-offs between cost, quality, and latency.

## 2. Experimental Setup

### 2.1 Models and provider

The experiment uses the Groq API with the following models:

| Component | Model |
|---|---|
| Small generation model | `openai/gpt-oss-20b` |
| Large generation model | `openai/gpt-oss-120b` |
| Router | `openai/gpt-oss-20b` |
| Quality judge | `openai/gpt-oss-120b` |

The small model handles requests that do not require extensive reasoning. The large model handles more complex requests and is also used to evaluate generated responses.

### 2.2 Pricing configuration

Estimated API costs are calculated using the published Groq Developer Plan rates configured in the experiment:

| Model | Input price (USD / 1M tokens) | Output price (USD / 1M tokens) |
|---|---:|---:|
| GPT-OSS-20B | $0.075 | $0.30 |
| GPT-OSS-120B | $0.15 | $0.60 |

Source: https://groq.com/pricing/

Pricing was read on 16 November 2026.

These figures represent estimated comparison costs using the configured published rates. Actual billing may differ. In particular, eligible Free Plan usage within applicable limits may cost $0.

### 2.3 Dataset

The evaluation dataset contains 30 travel-planning prompts:

| Complexity | Number of prompts |
|---|---:|
| Simple | 10 |
| Medium | 10 |
| Complex | 10 |
| **Total** | **30** |

The prompts represent different levels of travel-planning difficulty and include requests with varying requirements and constraints.

Each prompt is processed in five independent runs, resulting in 150 prompt-run observations per policy.

### 2.4 Compared policies

The experiment compares the following policies:

**A. Always Large (`A_large_only`)**

Every request is sent directly to the large model, `openai/gpt-oss-120b`.

This policy serves as the baseline because it consistently uses the higher-capability model.

**B. Model Routing (`B_routing`)**

A router first classifies the request and selects a generation model according to the following policy:

| Complexity | Selected model |
|---|---|
| Simple | Small |
| Medium | Small |
| Complex | Large |

If the router produces an invalid output, the system falls back to the large model.

Additional comparison policies include Small Only, Medium-to-Large, and Oracle Perfect Router. These are used for supplementary analysis rather than the primary research comparison.

### 2.5 Experiment execution

The collector performs five runs over the 30 prompts.

For each prompt and run, it records:

- Small-model generation.
- Large-model generation.
- Router prediction.
- Judge evaluation of the small-model response.
- Judge evaluation of the large-model response.

The expected total is 750 API calls across the five runs.

The collection process supports resuming incomplete runs, allowing previously completed records to be retained instead of generating them again.

## 3. Evaluation Method

### 3.1 Quality evaluation

A separate large-model judge evaluates each response using three criteria:

| Criterion | Description |
|---|---|
| Constraints | Whether the response follows the explicit requirements in the prompt. |
| Feasibility | Whether the proposed travel plan is realistic and reasonable. |
| Completeness | Whether the response sufficiently addresses the requested task. |

Each criterion receives an integer score from 0 to 2.

The maximum total score is 6. The total is normalized to a score out of 10.

A response is considered a passing response when its quality score is at least 8/10.

The pass rate is the percentage of responses that meet this threshold.

### 3.2 Cost measurement

API cost is calculated from the recorded input and output token usage using the configured price per million tokens.

The primary cost metric is estimated API cost per request.

For Model Routing, the policy cost includes the router call and the selected generation call.

For Always Large, the policy cost includes the large-model generation call.

Judge costs are excluded from policy cost per request because the judge is used for offline evaluation rather than serving the travel-planning request.

### 3.3 Latency measurement

Latency is measured for the policy execution path.

- Always Large: large-model generation latency.
- Model Routing: router latency plus selected generation latency.

The report includes mean latency, median latency (p50), and 95th-percentile latency (p95).

### 3.4 Quality-maintenance criterion

The experiment defines a non-inferiority margin of 5 percentage points.

Quality is considered maintained when the median pass-rate difference between a policy and Always Large is no worse than -5 percentage points.

This is an operational evaluation criterion for this experiment, not a claim of statistical significance.

## 4. Results

### 4.1 Primary comparison

The following table reports the median and minimum–maximum range across five runs.

| Metric | Always Large | Model Routing |
|---|---:|---:|
| Cost/request (USD) | $0.000649 [$0.000617–$0.000656] | $0.000573 [$0.000546–$0.000583] |
| Pass rate (%) | 96.7 [93.3–100.0] | 93.3 [90.0–96.7] |
| Quality (/10) | 9.83 [9.66–9.92] | 9.62 [9.49–9.74] |
| Mean latency (ms) | 2,703 [2,559–2,763] | 2,971 [2,962–3,165] |
| Latency p50 (ms) | 2,872 [2,617–2,950] | 2,721 [2,547–2,878] |
| Latency p95 (ms) | 4,196 [3,948–4,673] | 4,937 [4,661–5,554] |

### 4.2 Cost and quality trade-off

Compared with Always Large, Model Routing achieves:

- **11.2% lower median estimated cost per request.**
- **3.3 percentage points lower median pass rate.**
- **0.19 points lower median quality score out of 10.**
- **268 ms higher mean latency.**
- **741 ms higher p95 latency.**

The median pass-rate difference of -3.3 percentage points is within the predefined non-inferiority margin of -5 percentage points.

Therefore, Model Routing meets the experiment's operational quality-maintenance criterion while reducing estimated API cost.

However, the result also shows that cost savings come with a latency trade-off.

### 4.3 Results by complexity

The following table reports mean cost per request and mean quality score by prompt complexity.

| Policy | Simple | Medium | Complex |
|---|---:|---:|---:|
| Always Large | $0.000297 / 9.50 | $0.000697 / 10.00 | $0.000962 / 10.00 |
| Small Only | $0.000198 / 9.38 | $0.000393 / 9.70 | $0.000511 / 9.60 |
| Model Routing | $0.000235 / 9.38 | $0.000469 / 9.70 | $0.001030 / 10.00 |
| Medium-to-Large | $0.000235 / 9.38 | $0.000756 / 10.00 | $0.001030 / 10.00 |
| Oracle Perfect Router | $0.000198 / 9.38 | $0.000393 / 9.70 | $0.000962 / 10.00 |

Model Routing reduces the cost of simple and medium requests compared with Always Large.

For complex requests, however, Model Routing is more expensive than Always Large in this experiment. This occurs because the routing policy still incurs router overhead before sending the request to the large model.

The results suggest that routing is most beneficial when it can confidently direct a meaningful proportion of requests to a smaller model.

### 4.4 Router performance

The router achieved a median accuracy of 1.000 against the hand-labeled complexity categories, with a minimum–maximum range of 0.933–1.000 across runs.

One invalid router output occurred in run 5. The system handled this case by falling back to the large model.

This fallback mechanism helps prevent invalid router predictions from directly causing a request to be processed by an inappropriate model. Nevertheless, invalid outputs should still be considered when evaluating router reliability.

### 4.5 Consistency across runs

The mean per-prompt standard deviation of quality across runs was:

| Policy | Mean quality standard deviation |
|---|---:|
| Always Large | 0.335 |
| Small Only | 0.642 |
| Model Routing | 0.504 |
| Medium-to-Large | 0.399 |
| Oracle Perfect Router | 0.549 |

Always Large has the lowest quality variation across runs. Model Routing is less consistent than Always Large but more consistent than Small Only in this experiment.

## 5. Discussion

The results indicate that model routing can reduce estimated API cost while keeping response quality within the predefined acceptable margin.

The primary benefit comes from assigning simple and medium requests to the smaller model. These requests do not always require the additional capability of the large model, so using a smaller model can reduce token-based costs.

However, routing is not automatically beneficial for every request. Complex requests still require the large model, and the router adds an additional API call. Consequently, the complex-request cost under Model Routing is higher than the Always Large baseline.

Latency is another important consideration. Although routing reduces cost, its mean latency is higher because the system must execute the router before generating the final response. The p95 latency also increases, indicating that some requests experience a more noticeable delay.

For applications where cost is a major concern and a small increase in latency is acceptable, routing may be a practical strategy. For applications that prioritize response speed or consistent quality, always using a large model may remain preferable.

## 6. Limitations

Several limitations should be considered when interpreting these findings.

**Limited dataset size:** The experiment uses 30 prompts across five runs. The results may not represent all travel-planning requests or real-world user behavior.

**Limited model selection:** Only two generation models from the configured Groq provider are evaluated. Different models, providers, or pricing structures may produce different results.

**Judge-based evaluation:** Response quality is evaluated by a language-model judge. Although the judge applies consistent criteria, it may have its own biases or inconsistencies.

**No independent factual verification:** The judge does not independently verify the factual accuracy of recommended locations, opening hours, prices, routes, or travel times. A high quality score therefore does not guarantee that every travel recommendation is factually correct.

**Router reliability:** An invalid router output occurred in one run. Although the fallback mechanism handled it, invalid predictions can still affect system reliability and performance.

**Limited statistical evidence:** Five runs provide an initial comparison, not sufficient evidence for broad statistical conclusions. The reported medians and ranges should be interpreted as descriptive experimental results.

## 7. Conclusion

This project evaluates whether model routing can reduce API costs for travel-planning requests without substantially reducing response quality.

Across 30 prompts and five runs, Model Routing reduced median estimated cost per request by 11.2% compared with Always Large. Its median pass rate was 3.3 percentage points lower, remaining within the predefined non-inferiority margin of 5 percentage points.

Nevertheless, Model Routing increased mean latency by 268 ms and p95 latency by 741 ms. Its cost advantage was most evident for simple and medium requests, while complex requests were slightly more expensive because of router overhead.

Overall, the experiment suggests that model routing is a promising cost-optimization strategy for travel-planning applications. Its effectiveness depends on the distribution of request complexity, router reliability, model performance, and the application's tolerance for additional latency.

Future work should expand the dataset, evaluate more models and providers, improve router reliability, and introduce independent factual verification of travel recommendations.

## References

1. Groq. (2026). *Groq API Pricing*. https://groq.com/pricing/ (accessed 16 November 2026).
2. OpenAI. *GPT-OSS Models*. https://openai.com/
3. Project experimental dataset and analysis outputs. `results/` directory, five runs.
