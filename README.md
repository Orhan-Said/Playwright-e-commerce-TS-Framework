# Playwright e-commerce test framework (TypeScript)

A Playwright and TypeScript test framework for an online shop. It tests the shop
through the browser, through its REST and GraphQL APIs, and through its
database. The shop it tests is in this repository (`demo-shop/`), so the whole
suite runs on a fresh clone with no accounts, keys or network access.

The suite has 93 tests: 25 unit tests for the helpers, 32 API tests and 36
browser tests. They use the Page Object Model, Playwright fixtures and
[Faker](https://fakerjs.dev/) data.

## Quick start

You need Node.js 22.13 or later (`.nvmrc` pins 24).

```sh
npm ci
npx playwright install chromium
npx playwright test
```

Playwright starts the demo shop on `http://127.0.0.1:3917`, runs every test and
stops the shop. You do not need a `.env` file: the defaults come from
`.env.example`.

Other commands:

| Command                     | What it does                                                   |
| --------------------------- | -------------------------------------------------------------- |
| `npm run shop`              | Starts the demo shop on its own, so you can click around       |
| `npm test -- --project=api` | Runs one project: `unit`, `api` or `chromium`                  |
| `npm run test:headed`       | Runs the browser tests in a visible browser                    |
| `npm run test:ui`           | Opens Playwright's UI mode                                     |
| `npm run report`            | Opens the last HTML report                                     |
| `npm run lint`              | ESLint, then a Prettier check                                  |
| `npm run typecheck`         | `tsc --noEmit` with strict settings                            |
| `npm run measure`           | Times the suite with 1 worker and with the default (see below) |
| `npm run encrypt -- <text>` | Prints `<text>` encrypted with `SECRET`, for `.env`            |

## Layout

```
demo-shop/            The shop under test: plain Node, node:http and node:sqlite
PageObjects/          One class per page, plus the shared header and footer
Helpers/              Fixtures, API clients, DB access, dates, cards, data, reporter
Helpers/ApiHelpers/   REST and GraphQL clients and the typed shop API
TestData/             Products, the predefined user, test card numbers
EnumsAndDatatypes/    Shared enums and types
e2e/unit/             Tests for the helpers (no browser)
e2e/api/              API tests
e2e/ui/               Browser tests
scripts/              encrypt.js and measure-workers.js
```

## The demo shop

`demo-shop/server.js` has no dependencies beyond `graphql`. On every start it
deletes its SQLite file (`demo-shop/.data/shop.db`) and seeds it again from
`demo-shop/src/seed.js`: 14 products in three categories and one customer
account. So every run starts from the same data.

Pages: home, category, search (four results per page, sort by name or price),
product, cart, checkout (guest or signed in, standard or express shipping),
payment, order confirmation, sign in and account with order history.

REST API under `/api`:

| Endpoint                                                                               | Purpose                                |
| -------------------------------------------------------------------------------------- | -------------------------------------- |
| `GET /api/products`, `GET /api/products/:id`                                           | Search, filter, sort and page products |
| `POST /api/auth/register`, `/login`, `/logout`, `GET /api/auth/me`                     | Accounts and sessions                  |
| `GET`/`DELETE /api/cart`, `POST /api/cart/items`, `PATCH`/`DELETE /api/cart/items/:id` | The cart                               |
| `POST /api/orders`, `GET /api/orders`, `GET /api/orders/:number`                       | Orders                                 |

GraphQL at `POST /graphql`: `products`, `product(slug)`, `cart`, `me` (with
orders) and the `addToCart` mutation.

Rules the tests rely on:

- Standard shipping is $4.99, free from $100. Express is always $14.99.
- Quantities are 1 to 99 and cannot exceed stock.
- Payments are fake. The card number must pass the Luhn check, the brand must
  be Visa, Mastercard, American Express or Discover, the expiry must be in the
  future and the security code must have the right length for the brand.
  `4000000000000002` is always declined.
- A session id works as the `sid` cookie and as a Bearer token. This lets a test
  set things up through the API and then continue in the browser.

## Environment

`playwright.config.ts` loads `.env` and then `.env.example`, so a value in
`.env` wins. `.env` is ignored by git.

| Variable                                            | Default        | Meaning                                                                                                     |
| --------------------------------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------- |
| `ENV`                                               | `local`        | `local` starts the demo shop. `test` and `prod` point at `https://test.<DOMAIN>` and `https://www.<DOMAIN>` |
| `DOMAIN`                                            | empty          | Needed for `ENV=test` or `ENV=prod`                                                                         |
| `BASE_URL`                                          | empty          | Overrides everything above and does not start the shop                                                      |
| `SHOP_PORT`                                         | `3917`         | Port for the demo shop                                                                                      |
| `IS_MOBILE`                                         | `false`        | `true` runs the browser tests on a Pixel 5 profile                                                          |
| `SLOW_MO`                                           | `0`            | Milliseconds between browser actions                                                                        |
| `SECRET`                                            | demo value     | Key for `Helpers/Encryption.ts`                                                                             |
| `PREDEFINED_USER_EMAIL`, `PREDEFINED_USER_PASSWORD` | seed user      | The password is stored encrypted with `SECRET`                                                              |
| `FAKER_EMAIL_DOMAIN`                                | `example.test` | Domain for random emails                                                                                    |

The URL logic is in `Helpers/environment.ts` and tested in
`e2e/unit/environment.spec.ts`. Only `ENV=local` has been run against a real
server; there is no hosted test or production shop.

## Page objects

Every page class extends `PageObjects/BasePage.ts`, which gives it the header
and footer modules, `open()`, `assertUrl()`, `assertTitle()` and checks for the
success and error messages the shop shows after a form post.

`HomePage`, `SearchPage`, `ProductPage`, `CartPage`, `CheckoutPage`,
`PaymentPage`, `OrderConfirmationPage`, `LoginPage` and `AccountPage` each wrap
one page. `SharedModules/Header.ts` covers search, categories, the cart count
and the sign-in state. Locators use roles, labels and `data-testid` attributes.

Tests get page objects as fixtures from `Helpers/BaseTest.ts`:

```ts
import test from '@helpers/BaseTest';

test('adding updates the cart count', async ({ onProductPage }) => {
  await onProductPage.navigateToProductPage('canvas-tote-bag');
  await onProductPage.addToCart(2);
  await onProductPage.inHeader.assertCartCount(2);
});
```

## Helpers

| File                          | What it does                                                                                                                                                           |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BaseTest.ts`                 | Fixtures: one per page object, plus `rest`, `graphql`, `shopApi`, `shopper` (a Faker user registered through the API for this test) and `db` (one per worker)          |
| `ApiHelpers/RESTHelper.ts`    | `RestClient` wraps the test's `APIRequestContext`, so all calls in a test share one context, its base URL and its cookies. Returns status, headers and the parsed body |
| `ApiHelpers/GraphQLHelper.ts` | `GraphQLClient`: `execute()` returns data and errors, `query()` throws `GraphQLRequestError` if there are errors                                                       |
| `ApiHelpers/ShopApi.ts`       | Typed calls for setup: register, log in, add to cart, place an order, list orders                                                                                      |
| `BrowserSession.ts`           | `useApiSession()` gives an API session to the browser context                                                                                                          |
| `DBHelper.ts`                 | Read-only queries on the shop's SQLite file: orders, users, stock                                                                                                      |
| `DateHelper.ts`               | Month names, month offsets that clamp the day (31 January plus one month is 28 February), card expiry dates as `MM`/`YY`                                               |
| `creditCards.ts`              | Luhn check digit, Luhn-valid numbers with the right prefix and length per brand, security code length per brand                                                        |
| `randomDataGenerator.ts`      | Faker users with unique emails, US addresses and a valid card                                                                                                          |
| `Encryption.ts`               | AES encrypt and decrypt with `SECRET`, with a clear error when it is missing or wrong                                                                                  |
| `WebActionsHelper.ts`         | Base class with `click(locator, nth?)`, `enterValue()`, `goBack()` and `readValuesFromTextFile()`                                                                      |
| `environment.ts`              | Works out the base URL and whether to start the shop                                                                                                                   |
| `TestRunLogger.ts`            | Reporter that prints one summary line and writes `test-results/run-summary.json`                                                                                       |

## What the tests cover

Browser tests (`e2e/ui/`):

- Guest checkout from search to confirmation, paid by Visa, then checked in the
  database.
- Guest checkout with express shipping, paid by American Express.
- Signed-in checkout with saved details, for the seed customer and for a new
  Faker customer, with the order shown in the account history.
- Cart edge cases: empty cart, quantity changes, more than the stock, removing
  the last line, the guest cart kept after sign-in, separate carts per browser.
- Payment refusals: a bad Luhn digit, an expired card, a 3-digit code on
  American Express, an unsupported brand (JCB), and a declined card that is
  then paid with another card.
- Search, sorting, paging, categories, the product page and sign in.
- `apiSetup.spec.ts` fills a cart through the REST API, hands the session to
  the browser, checks out in the browser, then checks the order through REST,
  GraphQL and the database.

API tests (`e2e/api/`) cover products, the cart, accounts, orders, order
privacy and GraphQL. Unit tests (`e2e/unit/`) cover the helpers with literal
expected values.

## Reports

Each run writes:

- an HTML report in `playwright-report/` (`npm run report`)
- JUnit XML in `test-results/junit.xml`, which Jira Xray and most CI tools can
  import
- `test-results/run-summary.json` from `TestRunLogger`
- a trace and a screenshot for each failed test, under `test-results/`

## Parallel runs and timing

The config sets `fullyParallel: true`. Every test creates its own user or
cart, so tests do not share state. Locally `workers` is left at Playwright's
default, which is half the logical cores (8 on the machine below). CI uses 4
workers and 1 retry. Local runs do not retry, so a flaky test shows up as a
failure.

`npm run measure -- 3` runs the full suite 3 times with `--workers=1` and 3 times
with the default, alternating between the two, and saves every run in
`timings/`. "Wall clock" includes starting the shop and the browser;
"Playwright" is the duration Playwright reports.

Measured on 9 December 2026, two sets of 3 runs each:

| Set | Workers | Wall clock, median (range) | Playwright, median (range) |
| --- | ------: | -------------------------- | -------------------------- |
| A   |       1 | 23.0 s (20.5 to 29.1)      | 21.5 s (19.8 to 28.1)      |
| A   |       8 | 12.9 s (12.2 to 16.4)      | 12.3 s (11.3 to 15.4)      |
| B   |       1 | 25.2 s (22.1 to 28.5)      | 24.1 s (21.1 to 27.4)      |
| B   |       8 | 17.7 s (15.1 to 31.2)      | 16.0 s (14.3 to 29.0)      |

All 12 runs passed 93 of 93 tests.

Machine: Apple M3 Max, 16 logical cores, 64 GB, macOS 27.2.1, Node 24.18.0,
Playwright 1.65.2, Chromium 159.0.8154.6.

These numbers are noisy. Another application was using about 9 cores during
both sets (load average 25 to 45), which is why the ranges are wide and set B
has one 8-worker run at 31 s. With 8 workers the suite took roughly half to
two thirds of the single-worker time. Run `npm run measure` on an idle machine
before quoting a precise speed-up.

## Continuous integration

`.github/workflows/main.yml` runs on pull requests and on pushes to `main`. It
installs dependencies with `npm ci`, runs lint and the typecheck, installs
Chromium, runs the suite against the demo shop and uploads the HTML report even
when a step fails. Actions are pinned to commit SHAs. The job needs no secrets.

## VS Code snippets

`.vscode/Pages.code-snippets` has two snippets: `POM` for a new page class
that extends `BasePage`, and `SPEC` for a new spec file that uses the fixtures.

## Licence

MIT. See [LICENSE](LICENSE).
