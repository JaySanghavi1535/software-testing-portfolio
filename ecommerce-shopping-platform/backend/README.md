# E-commerce Shopping Platform — QA Portfolio Project

A full-featured e-commerce REST API built with Node.js, Express and MongoDB. This application serves as the system under test for a Software Quality Assurance (QA) portfolio.

The project includes the backend application, API documentation, Postman collection, QA documentation, manual testing evidence and a roadmap for API and UI automation.

> **Testing disclaimer:** All users, products, payments, email messages and other sample data are fictional. Payments use simulated gateways. No real money, card transactions or email accounts are used.

## Project Status

| Area | Status |
|---|---|
| Backend API (19 phases) | Implemented; stabilization changes applied |
| Manual API smoke testing | Batches 1–5 completed |
| QA documentation and Excel workbook | Prepared; broader scenario execution in progress |
| Postman collection and environment | Created; full collection execution pending |
| Playwright API automation | Planned; not yet applied |
| React storefront | Planned |
| React admin panel | Planned |
| Playwright UI automation and database checks | Planned |
| GitHub Actions CI and published reports | Planned |

See `PROJECT-TRACKER.md` for the detailed project checklist.

## Tech Stack

- Node.js 18+
- Express 4
- MongoDB and Mongoose 8
- Joi validation
- JWT access and refresh tokens
- bcryptjs
- Swagger (`swagger-jsdoc`, `swagger-ui-express`)
- Multer and xlsx
- Nodemailer
- Helmet and CORS
- express-rate-limit

## Backend Features

- **Authentication:** Registration, login, JWT access and rotating refresh tokens, logout, logout everywhere, login lockout, email verification, forgot/reset password and profile management.
- **Catalog:** Categories, products, variants, product images, banners, featured products, deals, related products and search suggestions.
- **Search and filtering:** Text search, multi-select filters, price, discount, rating, color and size filters, sorting, pagination and sidebar filter counts.
- **Shopping:** Cart, wishlist, address book and coupons.
- **Orders:** Checkout, COD, mock card payment, simulated Razorpay-compatible flow, order tracking, cancellation and shipping details.
- **Payments:** Mock payment gateway, test cards, simulated Razorpay orders, signature verification, webhooks and refunds.
- **Reviews:** One review per user per product, verified purchase badge and moderation.
- **Inventory:** Atomic stock changes, stock logs, low-stock list, CSV bulk stock updates and exports.
- **Bulk upload:** Product import from Excel and CSV with variants and per-row error reporting.
- **Admin:** Dashboard, users, orders, payments, stock movements, sales reports, order exports, audit logs, settings and bulk product actions.

## Project Structure

Current backend-oriented structure:

```text
src/
  server.js
  app.js
  config/
  routes/
  controllers/
  services/
  models/
  validators/
  middleware/
  utils/
  seed/

scripts/
  findSwaggerError.js
  verifyApiInventory.js
  checkSecrets.js

docs/
evidence/
  DEF/
  SMOKE/
  _private/       (excluded from Git)
  _setup/         (excluded from Git)

postman/
  collections/
  environments/

qa-docs/
sample-data/
uploads/           (uploaded files excluded from Git)
```

The longer-term portfolio layout may include:

```text
backend/
frontend/
admin-panel/
tests/
  api/
  ui/
  db/
postman/
qa-docs/
evidence/
.github/
  workflows/
```

The storefront, admin panel, automation tests and CI components are future development stages, not part of the current backend release.

## Getting Started

### Prerequisites

- Node.js 18 or later
- MongoDB running locally or an Atlas connection string
- Git (for repository setup)

### Installation

```bash
npm install
```

Create your local environment file:

```bash
# Windows PowerShell
Copy-Item .env.example .env
```

Edit `.env` before starting the application. Set:
- A strong, private `JWT_SECRET`
- `MONGO_URI` pointing to a disposable test database
- `SEED_ALLOWED_DB` matching that database name

### Seed the database

```bash
npm run seed
```

**Warning:** The seed script deletes and reloads data in the configured database. Use only a disposable test database. Never run it against a database containing data you need to preserve.

### Start the application

```bash
npm run dev
```

The API runs at `http://localhost:5000` by default.

## Available Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Start the application using nodemon |
| `npm start` | Start the application using Node.js |
| `npm run seed` | Delete and reload sample data in the permitted database |
| `npm run swagger:export` | Export the OpenAPI JSON without starting the server or database |
| `npm run verify:api -- <workbook.xlsx> [api-docs.json]` | Compare the workbook API Inventory with Swagger |
| `npm run sample` | Generate sample Excel and CSV product upload files |

## API Documentation

Once the server is running:

- API base: `http://localhost:5000/api`
- Swagger UI: `http://localhost:5000/api-docs`
- OpenAPI JSON: `http://localhost:5000/api-docs.json`

Swagger/OpenAPI is the reference for the API endpoint inventory.

## Environment Variables

| Variable | Default | Purpose |
|---|---|---|
| NODE_ENV | development | Application environment; production disables development-only endpoints |
| PORT | 5000 | Server port |
| MONGO_URI | None | MongoDB connection string |
| JWT_SECRET | None | JWT signing secret; required for production |
| SEED_ALLOWED_DB | None | Permitted database name for the seed script |
| JWT_EXPIRES_IN | 15m | Access token lifetime |
| REFRESH_TOKEN_DAYS | 7 | Refresh token lifetime |
| MAX_LOGIN_ATTEMPTS | 5 | Failed login attempts before lockout |
| LOCK_MINUTES | 15 | Account lockout duration |
| AUTH_RATE_LIMIT_MAX | 30 | Authentication requests per 15 minutes per IP |
| APP_URL | http://localhost:3000 | Base URL used in email links |
| EMAIL_MODE | console | Email mode: console, ethereal or smtp |
| EMAIL_FROM | None | Sender address when SMTP is configured |
| SMTP_HOST / SMTP_PORT | None | SMTP server configuration |
| SMTP_USER / SMTP_PASS | None | SMTP credentials |
| VERIFY_TOKEN_HOURS | 24 | Email verification token lifetime |
| RESET_TOKEN_MINUTES | 30 | Password reset token lifetime |
| REQUIRE_VERIFIED_FOR_CHECKOUT | true | Restricts checkout to verified users |
| RAZORPAY_MODE | simulated | Uses the simulated Razorpay gateway by default |
| RAZORPAY_KEY_ID | None | Required only for non-simulated mode |
| RAZORPAY_KEY_SECRET | None | Required only for non-simulated mode |
| RAZORPAY_WEBHOOK_SECRET | None | Required only for non-simulated mode |
| API_URL | http://localhost:5000 | Used by API inventory verification |

Never commit `.env` or actual credentials. `.env.example` contains placeholders only.

## Sample Test Accounts

The following accounts are fictional seed-data accounts for local testing only.

| Role | Email | Password | Notes |
|---|---|---|---|
| Admin | admin@shop.com | Admin@123 | Verified |
| User | john@shop.com | User@123 | Verified |
| User | jane@shop.com | User@123 | Verified |
| Deactivated | blocked@shop.com | User@123 | Login returns 403 |
| Unverified | unverified@shop.com | User@123 | Cannot check out |

Seeded sample data includes:
- 5 categories
- 21 products
- 7 coupons
- 6 banners
- 7 reviews
- 3 saved addresses
- Default store settings

**Seed safety:** The seed script deletes existing documents from the configured application collections before inserting sample data. It checks `SEED_ALLOWED_DB` against the database name in `MONGO_URI` before proceeding. It prints the target database and host, but does not print passwords.

## Using the API

1. Call `POST /api/auth/login`.
2. Use the returned access token in Swagger's **Authorize** option or as a Bearer Token in Postman.
3. When the access token expires, call `POST /api/auth/refresh`.
4. Each refresh token is intended for one-time use.

### Postman Setup

Import these files:

- `E-commerce API_V2.0.postman_collection.json`
- `E-commerce API.postman_environment.json`

Select the `E-commerce API - Local` environment.

The collection includes authentication token handling, order ID handling and response checks. Login and admin login requests are available for the respective user roles.

Manual API smoke testing has been performed in batches 1–5, with supporting evidence. The complete Postman collection has not yet undergone a full execution run.

## Endpoint Overview

Swagger is the source of truth for the complete API specification.

| Module | Main API areas |
|---|---|
| System | Health and public settings |
| Authentication | Register, login, refresh, logout, verification and password management |
| Addresses | Address CRUD and default address |
| Categories | Category management |
| Products | Product CRUD, filters, search, variants and images |
| Bulk Upload | Product template and Excel/CSV upload |
| Reviews | Product reviews and moderation |
| Banners | Public and admin banner management |
| Cart | Cart and cart item operations |
| Wishlist | Wishlist and move-to-cart |
| Coupons | Validation and coupon management |
| Inventory | Stock updates, logs, bulk upload and exports |
| Orders | Checkout, order history, tracking and cancellation |
| Payments | Mock payment, simulated Razorpay and refunds |
| Admin | Dashboard, users, orders, reports, audit logs and settings |
| Development-only | Test utilities for authentication, email and simulated Razorpay |

## Business Rules

- **Shipping:** Fee 5; free shipping for subtotals of 100 or more.
- **Order flow:** Pending, confirmed, shipped and delivered.
- **Stock:** Stock updates are atomic and cannot reduce inventory below zero. Changes are logged.
- **Payments:** COD, mock and simulated Razorpay payment flows are supported.
- **Refunds:** Refund behavior depends on order status and payment status.
- **Coupons:** Supports percentage and fixed discounts, minimum orders, maximum discounts, usage limits and validity dates.
- **Reviews:** One review per user per product. Hidden reviews are excluded from ratings.
- **Tracking:** Order tracking includes order stages and shipment information.
- **Lockout:** Five incorrect passwords trigger a 15-minute account lockout.

## Payments for Testing

The mock payment gateway supports fictional test card numbers.

| Test card | Expected result |
|---|---|
| 4111111111111111 | Success |
| 4242424242424242 | Success |
| 4000000000000002 | Declined |
| 4000000000009995 | Insufficient funds |
| 4000000000000069 | Expired card |

Razorpay runs in simulated mode by default. Its test flow includes order creation, signature verification, webhook simulation and refunds. No real payment account or live keys are required for the simulated flow.

## Emails in Development

With `EMAIL_MODE=console`, email messages are printed to the server console and kept in memory for local testing.

The development-only outbox endpoint can be used to retrieve test email content. Development endpoints are mounted only when `NODE_ENV` is not `production`.

## Response and Error Format

Successful response:

```json
{
  "success": true,
  "message": "...",
  "data": {}
}
```

Error response:

```json
{
  "success": false,
  "message": "...",
  "errors": []
}
```

Common HTTP status codes:

| Code | Meaning |
|---|---|
| 400 | Validation failure or business rule violation |
| 401 | Missing, invalid or expired token |
| 402 | Payment declined |
| 403 | Access not allowed |
| 404 | Resource not found |
| 409 | Conflict or duplicate operation |
| 429 | Account lockout or rate limit |
| 502 / 503 | Payment gateway issue or unavailable service |

## Testing and QA Deliverables

The QA portfolio includes an Excel workbook containing 648 designed test scenarios across application modules.

Current QA work includes:
- API inventory and Swagger comparison
- Test scenarios and test case design
- Manual API smoke testing
- Postman collection and environment
- Defect reporting and supporting evidence
- QA documentation and test planning

Smoke batches 1–5 have been completed. Broader scenario execution and regression coverage remain in progress.

Playwright API automation, UI automation, database checks, CI execution and final test closure reporting are planned future stages.

**Test results will only be marked Passed or Failed after actual execution and result review.**

## Known Limitations

- Razorpay is simulated by default; real gateway testing requires test credentials.
- Emails are printed to the console by default.
- Uploaded images are stored on local disk.
- Unpaid mock and Razorpay orders hold stock until cancelled.
- Logging out a session does not immediately invalidate an already-issued access token; it remains valid until expiry.
- Account lockout can potentially be abused to deny access to another user.
- The `xlsx` package has known security advisories; production use requires dependency and security review.
- Automated API and UI testing are not yet part of the current published backend baseline.

## Roadmap

1. Backend documentation and manual QA coverage
2. GitHub publication of the backend baseline
3. Playwright API automation and real MongoDB verification
4. Expanded API scenario automation
5. React storefront
6. React admin panel
7. Playwright UI automation and database checks
8. GitHub Actions CI, reports, regression and final QA closure documentation

## Author

QA Portfolio Project

Add professional contact details and LinkedIn profile before public release.