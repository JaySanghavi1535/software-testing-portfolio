# Support chatbot — manual testing

Practice project: plan and run a full manual cycle on a small support chatbot (hours, password recovery, contact, privacy).

**Cycle 1 status:** 41 passed · 4 failed · 1 blocked · 11 not run · 8 defects open.

## Start here
| Document | What you will find |
|---|---|
| [Requirements](requirements/chatbot-requirements.md) | Behaviour and acceptance criteria |
| [Review notes](test-plan/requirement-review-notes.md) | Gaps and assumptions |
| [Test plan](test-plan/chatbot-test-plan.md) | Risks, techniques, severity, exit criteria |
| [Traceability](test-plan/traceability-matrix.md) | Requirement to test case mapping |
| [Exploratory charter](test-plan/exploratory-charter.md) | Unscripted testing |
| `test-scenarios/`, `test-cases/`, `test-data/` | 31 scenarios, 57 cases, inputs |
| [Bug report guide](defect-reports/bug-report-template.md) | How defects are written up |
| [Summary report](test-summary/test-summary-report.md) | Interim results and release decision |
| [Defect log](defect-reports/AI_Chatbot_Defect_Report.xlsx) | 8 defects with steps and impact |

## Cycle 1 results
| Passed | Failed | Blocked | Not run |
|---|---|---|---|
| 41 | 4 | 1 | 11 |

**Recommendation: do not release.** See the [summary report](test-summary/test-summary-report.md).

## Running the tests
1. Open `chatbot/index.html` in Chrome or Edge. It is a rule-based practice bot with deliberate flaws.
2. Run cases in priority order and record the actual reply.
3. Raise a bug report for each failure, with a screenshot.
4. Reload the page for a fresh session.

## Scope
Manual testing of a text chat in English. All names and contact details are sample data.
