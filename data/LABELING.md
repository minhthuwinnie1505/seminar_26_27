# Complexity labels

The labels in `prompts.json` were assigned **by hand, before any router call**, and are never changed after seeing router output.

| Label | Definition |
|---|---|
| simple | Asks only for suggestions of places. No itinerary, no budget, no constraint. |
| medium | Multi-day itinerary for one person with exactly one explicit constraint: the budget. |
| complex | Multi-day itinerary with several interacting constraints: group composition, health or mobility, diet, weather, budget, transport. |

TODO(team): have a second member label all 30 independently and report the agreement in REPORT.md. Disagreements go to a third member.
