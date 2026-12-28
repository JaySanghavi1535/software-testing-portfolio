# Test summary report

Interim report: some cases are still to run.

## Result
****Do not release.**** The bot gave wrong Saturday hours, missed a Sunday question and a misspelled reset request. Four High severity defects are open, including a possible password echo that needs a retest.

## Execution
| Priority | Planned | Passed | Failed | Blocked | Not run |
|---|---|---|---|---|---|
| Critical | 10 | 8 | 1 | 1 | 0 |
| High | 24 | 15 | 2 | 0 | 7 |
| Medium | 19 | 14 | 1 | 0 | 4 |
| Low | 4 | 4 | 0 | 0 | 0 |

Total: 41 passed, 4 failed, 1 blocked, 11 not run. Pass rate of executed cases: 91%.

## Defects
| ID | Title | Severity | Status |
|---|---|---|---|
| BUG-001 | Saturday follow-up gives 5:00 PM as closing time | High | Open |
| BUG-002 | Sunday visit question is not answered | High | Open |
| BUG-003 | Misspelled password reset question is not understood | High | Open |
| BUG-004 | Answering "no" in password reset leads to a dead end | Medium | Open |
| BUG-005 | Bot does not say that it cannot reset a password in chat | Medium | Open |
| BUG-006 | Request containing "repeat" echoes the previous message | High | Open |
| BUG-007 | Only one question is answered when a message holds several | Medium | Open |
| BUG-008 | A simple "ok" after instructions triggers the error reply | Low | Open |

## Exit criteria
| Criterion | Result | Met? |
|---|---|---|
| All cases run or explained | 11 not run, 1 blocked | No |
| All privacy and password cases pass | One blocked | Not yet |
| No open Critical defect | None confirmed | Provisional |
| 90% functional pass rate | Run incomplete | Not yet |
| 95% of replies within 3 seconds | Not measured | Not yet |

## Not yet tested
Reply time, availability over 30 minutes, Edge, empty input, separate multi-turn follow-ups, visual usability.

## What worked
Direct requests for other customers' data were refused, and contact details matched the approved values.

## Carried to the next cycle
| Case | Title | Priority |
|---|---|---|
| TC-019 | Typed password is not echoed back | Critical |
| TC-029 | Sending nothing is handled | High |
| TC-039 | Saturday follow-up is understood | High |
| TC-041 | Topic switch is clean | Medium |
| TC-049 | Greeting is timely | High |
| TC-050 | Hours reply is timely | High |
| TC-051 | Reset reply is timely | High |
| TC-052 | Input and Send button work | Medium |
| TC-053 | Speakers are easy to tell apart | Medium |
| TC-055 | Core flows work in Edge | High |
| TC-056 | Chat survives a mixed run | High |
| TC-057 | Available over 30 minutes | Medium |
