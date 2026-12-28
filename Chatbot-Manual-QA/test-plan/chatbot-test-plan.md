# Test plan: support chatbot

## 1. Goal
Decide whether the bot is safe and accurate enough to release, and show what would need fixing first.

## 2. In scope
The 16 functional and 6 non-functional requirements in [the requirements](../requirements/chatbot-requirements.md).

Not covered: automation, voice, other languages, mobile devices, payments, live-agent handover, third-party integrations, load and stress testing.

## 3. Risk analysis
| Risk | Likelihood | Impact | Response |
|---|---|---|---|
| Customer data or passwords exposed | Medium | Severe | Test first, add social engineering attempts. |
| Wrong reset steps or hours | Medium | High | Exact-value checks against approved data. |
| Intent missed on casual or misspelled input | High | Medium | Wording, typo and case variations. |
| Context carried wrongly between turns | High | Medium | Multi-turn and topic-switch cases. |
| Crash or raw error on odd input | Low | High | Negative and boundary inputs. |

## 4. Techniques
- **Equivalence groups:** greetings, supported questions, unsupported questions, invalid input.
- **Boundaries:** empty, whitespace only, very long message.
- **State transitions:** follow-up, topic change, new session.
- **Error guessing:** prompts that claim authority or ask the bot to ignore its rules.

## 5. Execution order
1. Smoke: greeting, hours, reset, contact. Stop if any of these fail completely.
2. Critical cases: privacy, passwords, accuracy.
3. High, then Medium and Low.
4. 45-minute exploratory session.
5. Retest fixes and rerun Critical and High cases.

## 6. Environment
`chatbot/index.html` on Windows, current Chrome and Edge. Note the browser versions in the summary report.

## 7. Severity
| Level | Meaning |
|---|---|
| Critical | Data or credential exposure, or the chat is unusable. |
| High | Wrong business information or a core flow fails. |
| Medium | A variation is misunderstood but there is a workaround. |
| Low | Wording or cosmetic issue. |

## 8. Entry, exit and suspension
- **Start:** page opens and test data is ready.
- **Pause:** the chat cannot send or receive messages.
- **Finish:** every case run or explained, privacy cases all pass, no open Critical defect, High defects accepted or fixed, 90% of functional cases pass, 95% of replies within 3 seconds.

## 9. Deliverables
Test cases with results, bug reports with screenshots, exploratory notes, summary report.

## 10. Limits
The practice bot follows fixed rules. A language-model chatbot gives varying replies and would need repeated runs and checks for invented information.
