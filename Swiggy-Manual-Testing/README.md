# Swiggy Manual Testing Project

A structured manual testing project for the Swiggy food delivery application, covering test scenario design, detailed test cases, defect reporting, requirements traceability, and test execution reporting.

---

## Project Overview

This project focuses on manual testing of the Swiggy food delivery application to validate important user workflows, identify functional and UI defects, and document the QA testing process.

The testing covers major user journeys such as registration, login, location selection, restaurant search, menu browsing, cart management, checkout, payment, order tracking, and other application features.

The project demonstrates practical QA activities through structured test documentation and defect reporting.

---

## Objectives

- Validate major application functionalities and user workflows.
- Design structured test scenarios and detailed test cases.
- Perform functional, negative, and UI testing.
- Identify and document application defects.
- Prioritise defects based on severity and priority.
- Maintain traceability between requirements, scenarios, test cases, and bugs.
- Prepare a test summary with execution metrics and observations.

---

## Scope of Testing

| # | Module |
|---|---|
| 1 | Registration & Login (OTP-based authentication) |
| 2 | Location Detection (GPS and Manual Selection) |
| 3 | Restaurant Search & Listing |
| 4 | Menu & Item Selection |
| 5 | Cart Management |
| 6 | Coupons & Offers |
| 7 | Checkout & Address Management |
| 8 | Payment Processing |
| 9 | Order Tracking |
| 10 | Order History & Reorder |
| 11 | Cancellation & Refund |
| 12 | Profile & Address Management |
| 13 | Table Booking |
| 14 | Help & Support |
| 15 | Swiggy One Subscription |

**Out of Scope:** Backend and database validation, performance testing, security penetration testing, and iOS-specific testing.

---

## Testing Types

- Functional Testing
- Negative Testing
- UI Testing
- Smoke Testing
- Sanity Testing
- Risk-based Testing

Risk-based testing focused particularly on authentication, cart, checkout, payment, and order-related workflows.

---

## Test Environment

| Parameter | Details |
|---|---|
| Device | Android smartphone |
| Operating System | Android |
| Computer | Windows laptop |
| Browsers | Chrome, Microsoft Edge |
| Network | Wi-Fi and Mobile Data |
| Application | Swiggy Android Application |

---

## Repository Structure

```text
Swiggy-Manual-Testing/
│
├── README.md
│
├── Test_Scenarios/
│   └── Swiggy_TestScenarios.xlsx
│
├── Test_Cases/
│   └── Swiggy_TestCases.xlsx
│
├── Bug_Report/
│   └── Swiggy_Bug_Report.xlsx
│
├── Test_Summary/
│   └── Swiggy_Test_Summary_Report.docx
│
├── RTM/
│   └── Swiggy_RTM_MidQA.xlsx
│
└── Evidence/
    └── Screenshots/
```

---

## Deliverables Summary

| Document | Description | Count |
|---|---|---:|
| Test Scenarios | High-level positive and negative testing scenarios | 108 |
| Test Cases | Detailed test cases with preconditions, steps, and expected results | 89 |
| Bug Report | Documented defects with severity, priority, and reproduction steps | 16 |
| Test Summary Report | Execution metrics, defect summary, observations, and recommendations | 1 |
| RTM | Requirements linked to scenarios, test cases, and defects | 32 requirements |

---

## Test Execution Summary

### Test Case Execution

| Metric | Count |
|---|---:|
| Total Test Cases Designed | 89 |
| Executed | 74 |
| Passed | 65 |
| Failed | 9 |
| Not Executed | 15 |
| Execution Progress | 83.15% |
| Pass Rate (Executed Cases) | 87.84% |

### Test Scenario Execution

| Metric | Count |
|---|---:|
| Total Scenarios Designed | 108 |
| Executed | 79 |
| Passed | 68 |
| Failed | 11 |
| Not Executed | 29 |
| Execution Progress | 73.15% |
| Pass Rate (Executed Scenarios) | 86.08% |

**Note:** Pass rate is calculated using executed test cases or scenarios only. Not Executed items are excluded from the pass-rate calculation.

---

## Defect Summary

A total of 16 defects were documented during testing.

### Severity-wise Distribution

| Severity | Count |
|---|---:|
| Critical | 2 |
| High | 6 |
| Medium | 6 |
| Low | 2 |
| **Total** | **16** |

### Defect Status

| Status | Count |
|---|---:|
| New | 6 |
| Open | 6 |
| Closed | 4 |
| **Total** | **16** |

### Key Defects

| Bug ID | Module | Defect Summary | Severity |
|---|---|---|---|
| SWG-BUG-001 | Cart / Offers | Coupon discount is not reflected in the final order total | High |
| SWG-BUG-004 | Payments | App crashes when moving to the payment page | Critical |
| SWG-BUG-006 | Checkout / Address | Order can be placed without selecting a delivery address | Critical |
| SWG-BUG-007 | Login / Authentication | User session remains active after logout | High |
| SWG-BUG-011 | Cart | Cart total is not recalculated after removing an item | High |
| SWG-BUG-015 | Cart | Remove / decrement control does not respond on the first tap | High |
| SWG-BUG-016 | Address | App crashes when special characters are entered in the address field | High |

---

## Risk-Based Focus Areas

Special attention was given to workflows that can directly affect the user experience and order completion:

- Authentication and OTP validation
- User session handling
- Restaurant search and item selection
- Cart quantity and total calculation
- Coupon application and discount validation
- Delivery address and checkout
- Payment processing
- Order tracking and cancellation

---

## Tools Used

- **Microsoft Excel** – Test scenarios, test cases, bug report, and RTM.
- **Microsoft Word** – Test Summary Report.
- **Android Smartphone** – Application testing and execution.
- **Google Chrome / Microsoft Edge** – Browser usage and supporting activities.
- **Trello** – Task tracking, where applicable.

---

## How to Use This Repository

1. Start with this README for an overview of the project.
2. Review the Test Scenarios document for high-level test coverage.
3. Open the Test Cases document for detailed test steps and execution results.
4. Check the Bug Report for identified defects and their current statuses.
5. Read the Test Summary Report for execution metrics, observations, and recommendations.
6. Refer to the RTM to understand requirement-to-test traceability.

---

## Project Notes

- This is a self-initiated manual testing project created for learning and portfolio demonstration.
- Testing was performed on the publicly available Swiggy application.
- No internal systems, private APIs, or confidential data were accessed.
- Test results and defect observations are documented in the project deliverables.
- Not Executed test cases and scenarios are clearly identified in the respective documents.
- Defect statuses represent the documented status in the Bug Report and do not independently confirm that a fix has been verified.

---

## Skills Demonstrated

- Test Scenario Design
- Detailed Test Case Design
- Functional and Negative Testing
- UI Testing
- Smoke and Sanity Testing
- Defect Identification and Reporting
- Severity and Priority Classification
- Requirements Traceability Matrix (RTM)
- Test Execution Reporting
- Risk-based Testing
- QA Documentation

---

**Project:** Swiggy Manual Testing  
**Documentation:** Test Scenarios, Test Cases, Bug Report, RTM, and Test Summary Report