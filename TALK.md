# Recorded talk

**Link:** <paste the unlisted YouTube or shared Drive link here>

Title: Model Routing for Travel Planning: Cost per Request vs. Quality
Speakers: Nguyễn Trần Minh Thư, Hoàng Trí Luật
Language: Vietnamese (slides in English; see `slides.pdf`)
Length: <mm:ss, at most 8:00>

Before submitting: open the link in a private window to confirm it plays without signing in.

## Where each required element appears in the recording

| Required element | Slide | Speaker | Time in recording |
|---|---:|---|---|
| Opens with the question | 1 | Thư | <mm:ss> |
| Why we chose the topic | 2 | Thư | <mm:ss> |
| Setup: models, prices, A vs B | 3 | Thư | <mm:ss> |
| How quality is scored | 4 | Luật | <mm:ss> |
| Measurement running (`npm run measure`) | 5 | Luật | <mm:ss> |
| Headline number with unit and spread | 6 | Thư | <mm:ss> |
| Results by level, router accuracy | 7 | Thư | <mm:ss> |
| Limits | 8 | Luật | <mm:ss> |
| Recommendation, including when not to use it (closing) | 9 | Luật | <mm:ss> |

## Where the numbers on the slides come from

- Slides 3 to 7: `results/summary.md` (produced by `npm run measure`) and `config.json`.
- Slide 9: `results/simulation/simulation.md` (produced by `npm run simulate:measured`; a cost model, not a measurement).
- Slide 2 is motivation only and its figures come from published surveys, not from our logs (read on 23 November 2026):
  - 59% of US leisure travellers took a solo trip in the past five years, up from 46% in 2025: TravelBoom 2026 Leisure Travel Study, as reported at https://gcn.com/?p=21075 (24 August 2026).
  - 56% of travellers used AI for travel in the past 12 months, up from 43%: Phocuswright, *The AI Surge*, https://www.phocuswire.com/news/online/shift-travel-behavior-ai-surge-phocuswright-research
  - 67% use AI to plan trips and trust fell from 67% to 56%: TravelBoom 2027 Leisure Travel Study, https://www.prnewswire.com/news-releases/travelers-are-using-ai-more-and-trusting-it-less-travelbooms-2027-leisure-travel-study-finds-302941655.html (17 November 2026).
  - These are US surveys and are not specific to Vietnam.
