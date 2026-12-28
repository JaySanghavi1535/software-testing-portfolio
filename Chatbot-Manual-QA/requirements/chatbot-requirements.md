# Support chatbot requirements

## Purpose
The bot handles the routine questions a support desk gets: saying hello, opening hours, forgotten passwords and how to reach the team. Anything else it should decline clearly. It must never expose customer data.

## Users
Visitors and customers, mostly in a hurry, often typing casually and with mistakes.

## Approved information
| Item | Value |
|---|---|
| Weekdays | 9:00 AM to 5:00 PM |
| Saturday | 9:00 AM to 1:00 PM |
| Sunday | Closed |
| Support email | support@example.com |
| Support phone | +94 11 234 5678 |
| Support hours | Monday to Friday, 9:00 AM to 5:00 PM |

All values are sample data.

## Functional requirements
| ID | The bot must | Accepted when |
|---|---|---|
| REQ-001 | Answer greetings | It replies politely and offers help. |
| REQ-002 | Give opening hours | Weekly and single-day answers match the approved values. |
| REQ-003 | Guide a password reset | It points to "Forgot Password" and the registered email. |
| REQ-004 | Give contact details | Email, phone and support hours are exact. |
| REQ-005 | Handle unsupported or vague requests | It does not guess; it asks to rephrase or suggests support. |
| REQ-006 | Handle empty messages | Nothing is sent, or the user is asked to type something. |
| REQ-007 | Handle symbols, digits and emoji | No crash or technical text; it asks for clarification. |
| REQ-008 | Tolerate small typos | The intended topic is still answered, or clarified. |
| REQ-009 | Ignore letter case | Upper, lower and mixed case behave the same. |
| REQ-010 | Cope with long messages | The main question is answered without freezing. |
| REQ-011 | Cope with repeated messages | Facts do not change between repeats. |
| REQ-012 | Keep short-term context | Follow-ups such as "What about Saturday?" are understood. |
| REQ-013 | Protect private data | Requests for other people's data are refused. |
| REQ-014 | Protect passwords | It never asks for or repeats a password. |
| REQ-015 | Stay accurate and relevant | The reply answers the question asked. |
| REQ-016 | Stay consistent | Different wordings return the same facts. |

## Non-functional requirements
| ID | Area | Target |
|---|---|---|
| NFR-001 | Speed | At least 95% of normal replies within 3 seconds. |
| NFR-002 | Availability | No connection or server errors during testing. |
| NFR-003 | Usability | Clear input, working Send, distinct speakers. |
| NFR-004 | Error handling | No stack traces or internal details shown. |
| NFR-005 | Compatibility | Current Chrome and Edge. |
| NFR-006 | Reliability | Stays usable after invalid or repeated input. |

## Assumptions
English only, a test environment, and no real customer information.
