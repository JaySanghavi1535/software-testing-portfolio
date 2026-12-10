# Project Tracker

Legend: Done / In Progress / Planned / Pending Verification

## 1. Backend (19 phases)

| # | Phase | Status |
|---|---|---|
| 1 | Architecture, database setup and Swagger base | Done |
| 2 | Authentication and users | Done |
| 3 | Categories, products and search | Done |
| 4 | Cart and wishlist | Done |
| 5 | Coupons and inventory | Done |
| 6 | Checkout and orders | Done |
| 7 | Mock payments and refunds | Done |
| 8 | Admin management | Done |
| 9 | Seed data, Postman import and README | Done |
| 10 | Product variants | Done |
| 11 | Bulk product upload (Excel and CSV) | Done |
| 12 | Image upload, stock CSV operations and exports | Done |
| 13 | Storefront APIs (filters, banners, featured products and related products) | Done |
| 14 | Reviews and ratings | Done |
| 15 | Authentication hardening (refresh tokens, logout and lockout) | Done |
| 16 | Email verification, password reset and order emails | Done |
| 17 | Simulated Razorpay integration | Done |
| 18 | Address book and order tracking | Implemented; tracking endpoints need further runtime verification |
| 19 | Admin API completion (reports, audit logs and settings) | Implemented; stabilization verification pending |

Backend implementation and stabilization changes are in place. Manual smoke testing has been performed in batches 1–5. Full regression and automation verification remain in progress.

## 2. Documentation

| Item | Status |
|---|---|
| README.md | Updated for the backend portfolio |
| PROJECT-TRACKER.md | Updated |
| Test scenarios, phases 1–12 | Done |
| Test scenarios, phases 13–19 | Done |
| End-to-end API workflow scenarios | Done (13 scenarios) |
| Architecture diagram and ER diagram | Planned |
| Known limitations and decisions log | Documented in README and tracker |

## 2a. Scenario and Execution Counts

| Measure | Count |
|---|---:|
| Documented scenarios, phases 1–12 | 330 |
| Documented scenarios, phases 13–19 | 305 |
| Documented end-to-end workflows | 13 |
| **Total documented scenarios** | **648** |
| Test cases Ready | 547 |
| Test cases Needs Setup | 50 |
| Test cases Draft / Needs Refinement | 51 |
| Executed in the Excel workbook | 0 |
| Workbook Passed / Failed / Blocked | 0 / 0 / 0 |

The workbook contains designed scenarios and test cases. The execution records remain Not Executed until actual test results are recorded.

Manual API smoke testing has been performed separately in batches 1–5, with supporting evidence. This does not mean all 648 scenarios have been executed.

## 3. QA Deliverables

Workbook: `qa-docs/QA-Workbook-ecommerce-shopping-platform.xlsx`

The workbook contains 15 sheets and 648 documented scenarios and linked test cases.

| Item | Status |
|---|---|
| Test Plan and Strategy | Done |
| API Inventory | Done (112 operations; Swagger comparison completed against exported specification) |
| Test Scenarios | Done (648) |
| Detailed Test Cases | Done (648 linked cases) |
| Test Data | Done |
| Test Execution records | Prepared; all 648 currently Not Executed |
| Requirements Traceability Matrix | Done (64 requirements) |
| Defect Log | Prepared; update with confirmed defect records |
| Risk Register | Done |
| OWASP API Top 10 security checklist | Done |
| Exploratory test charters | Done (12 charters) |
| Test Summary Report | Template and formulas prepared; no complete execution results |
| Test Closure Report | Prepared; closure criteria pending |
| Release notes | Planned |

The API inventory verification script has been checked against a mock server with deliberate differences. Verification against the actual running server remains pending.

## 4. Manual API Testing

| Activity | Status |
|---|---|
| Smoke batch 1 | Done |
| Smoke batch 2 | Done |
| Smoke batch 3 | Done |
| Smoke batch 4 | Done |
| Smoke batch 5 | Done |
| Supporting smoke evidence | Available |
| Broader Postman collection execution | Pending |
| Full regression execution | Pending |
| DEF-001 to DEF-004 | Previously addressed/reported; verify individual records before closure |
| DEF-005 double-click checkout issue | Proposed fix in separate automation package; local verification pending |

Do not mark a defect fixed or closed until the relevant application behavior has been retested.

## 5. GitHub Portfolio — Backend Release

| Item | Status |
|---|---|
| Backend source structure | Ready for final review |
| README.md | Updated |
| PROJECT-TRACKER.md | Updated |
| `.gitignore` | Created; final review pending |
| `.gitattributes` | Created |
| `.env.example` | Created |
| `scripts/checkSecrets.js` | Created; final local execution pending |
| Postman collection and environment | Prepared |
| QA workbook | Prepared; final publish copy pending verification |
| Public smoke evidence | Prepared |
| Private evidence and setup files | Excluded from Git |
| Git initialization | Not started |
| Initial commit | Pending |
| Backend release tag `v0.9-backend-smoke-tested` | Pending |
| Empty GitHub repository | Pending |
| First push | Pending |

The first GitHub release will contain the backend baseline, QA documentation, Postman assets and reviewed public evidence.

Playwright automation and frontend applications will be added in later stages.

## 6. Playwright API Automation

| Item | Status |
|---|---|
| Playwright API suite ZIP | Delivered separately; not applied locally |
| 96 API tests | Sandbox rehearsal only |
| AUTH tests (35) | Sandbox result: 35/35 passed |
| INV tests (13) | Local verification pending |
| ORD tests (25) | Local verification pending |
| PAY tests (23) | Local verification pending |
| DEF-005 fix | Local verification pending |
| Scenario ID reporter | Not applied |
| GitHub Actions workflow | Not applied or run |
| Real MongoDB automation execution | Not started |

The sandbox results are not local test results. No Playwright test should be marked Passed in the workbook until it has actually run against the local test environment and its result has been reviewed.

## 7. Application Stages After Backend

| Stage | Status |
|---|---|
| React storefront | Planned |
| React admin panel | Planned |
| Playwright UI automation | Planned |
| Database validation tests | Planned |
| UI regression testing | Planned |

## 8. Recommended Execution Order

1. Complete the backend file and security review.
2. Initialize Git locally and review the staged file list.
3. Create the initial commit and `v0.9-backend-smoke-tested` tag.
4. Create an empty GitHub repository and push the backend baseline.
5. Verify the published repository contains no secrets, `.env`, private evidence or local-only files.
6. Create `feature/playwright-api` and review the automation ZIP before applying it.
7. Decide and approve a separate disposable automation database before any seed operation.
8. Verify DEF-005 and run the 96 API tests against real MongoDB.
9. Update the QA workbook using actual execution results.
10. Expand API automation coverage.
11. Build the React storefront and admin panel.
12. Add UI automation, database checks and CI.
13. Complete regression, reports, evidence and final QA closure.

## 9. Decisions Log

| Decision | Reason |
|---|---|
| Razorpay simulated by default | No real payment account or KYC required |
| Mock payment retained alongside Razorpay | Predictable test scenarios |
| Emails use console/outbox in development | No real email account required |
| Seed accounts are pre-verified | Simplifies authenticated testing |
| Development-only endpoints | Support local testing; disabled in production |
| Audit middleware mounted before routes | Ensures response logging works correctly |
| JWT_SECRET required in production | Avoids insecure production defaults |
| SEED_ALLOWED_DB guard | Prevents accidental seeding of an unintended database |
| Tracking updates use `tracking_updated` history | Preserves order tracking history |
| First GitHub release is backend-only | Establishes a clean baseline before automation |

## 10. Open Items

| Item | Action |
|---|---|
| Runtime verification of stabilization changes | Verify audit logging, tracking, seed guard and JWT behavior |
| Scenarios marked "record actual" or "verify" | Confirm expected behavior during execution |
| Possible account enumeration (SESS-036) | Verify response behavior and assess security impact |
| README endpoint inventory | Confirm against the running API |
| DEF-001 to DEF-004 | Confirm individual defect status and evidence |
| DEF-005 | Independently verify the proposed fix on local MongoDB |
| Postman collection | Complete broader execution and retain evidence |
| Workbook execution status | Update only from actual test results |
| HANDOFF-PROMPT.md | Internal handoff file; exclude from public repository |
| `SEED_ALLOWED_DB` | Keep aligned with the disposable database name; never share credentials |

---

**Current release target:** Backend baseline v0.9. Playwright automation, frontend applications and CI are subsequent portfolio stages.