# AI-LOG

Tool: Claude (claude.ai chat), used by TODO members.

## What the assistant was used for
| Part | What it did |
|---|---|
| Choosing the direction | Proposed the question, the 30-prompt design and the A/B structure |
| Repository | Wrote the first version of the harness (`src/`), the replay mode, the 30 prompts, the scoring and the document templates |
| Prices | Looked up current prices; the team verified them on the official pricing page |

## Changed
- TODO: things your team changed in the assistant's output (examples to look for: prompts rewritten, labels changed, judge rubric changed, config values changed). Write only what really happened.

## Rejected
- Price figures from blog posts and news articles that came up in the assistant's web search: not used. Only https://platform.claude.com/docs/en/about-claude/pricing (read 2026-11-14) is cited.
- TODO: anything else you refused to accept.

## What the assistant got wrong, and how we caught it
*The rubric asks for at least one real entry, in the same spirit: a fact, or a benchmark that measured the wrong thing. Fill this in from your own checking and do not invent one.*
- TODO: what was wrong, how you noticed (a log, a doc page, a failing test), what you did.
  Things worth actively checking: model ID strings; whether the model accepts the `temperature` setting; whether output token counts include hidden reasoning; whether the judge scores differ from your hand scores; whether the router really returns valid JSON.
