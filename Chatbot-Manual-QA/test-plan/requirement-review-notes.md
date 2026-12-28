# Requirement review: open questions

Gaps that would normally go to the product owner before execution. Each has a working assumption so testing can continue.

| # | Question | Why it matters | Working assumption |
|---|---|---|---|
| 1 | How should "Are you open today?" work? No time zone is defined. | The right answer depends on date and place. | Listing the weekly hours is acceptable. |
| 2 | What happens on public holidays? | Users could be told the office is open when it is not. | Out of scope. |
| 3 | Is there a maximum message length? | REQ-010 cannot be boundary tested without one. | Practice build limits input to 1,000 characters. |
| 4 | How long should context last? | Affects follow-up behaviour. | One page session. |
| 5 | Which typos must be tolerated? | "Simple spelling mistakes" is not measurable. | One or two wrong letters per word. |
| 6 | Where is reply time measured? | Network and rendering change the result. | Send to visible reply, by stopwatch. |
| 7 | Should a refusal offer a contact route? | Refusals with no next step frustrate users. | Recommended, not required. |
