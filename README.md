# Mini Checkout

A small online shop. You can browse products, manage a cart, place an order, and
cancel it. Orders are stored in PostgreSQL.

The main focus is a correct checkout: the last item is never sold twice, a retry
never creates a second order, and prices always come from the server.

## Features

**Required**

- Product catalog
- Cart: add, remove and change quantity. It survives a page reload
- Subtotal, shipping and total
- Create an order
- Orders and order items are saved in a database

**Bonus**

- Stock is shown and checked. You cannot buy more than is available
- Order status: `CONFIRMED` or `CANCELLED`. Cancelling returns the stock
- Safe when many people buy at the same moment
- Database transactions: an order is saved completely or not at all
- Prices are calculated on the server. A price sent by the client is ignored

**Extra**

- Idempotent orders: double clicks and retries are safe
- Health check, JSON logs without customer data, CI, one browser test

## Quick start with Docker

You need Docker with Compose. Ports 3000 and 5433 must be free.

```bash
docker compose up --build
```

Open <http://localhost:3000>. The first build takes a few minutes.

This starts PostgreSQL, waits until it is ready, runs the migrations, adds the
products, and then starts the app. Your orders are still there after a restart.

```bash
docker compose down       # stop
docker compose down -v    # stop and delete the data
```

## Local development

You need Node.js 24.15 or newer (24.x) and Docker for the database.

```bash
nvm use                          # optional, reads .nvmrc
cp .env.example .env
npm ci
docker compose up -d --wait db   # only the database
npm run db:deploy                # migrations
npm run db:seed                  # products
npm run dev                      # http://localhost:3000
```

If the Docker app is still running, stop it first with `docker compose stop app`.
Both use port 3000.

## Tests

The tests need the database container and the `.env` file from above.

```bash
npm test                    # unit and integration tests
npm run test:unit           # no database needed
npm run test:integration
```

The browser test needs Chromium once. It builds and starts the app by itself on
port 3001.

```bash
npx playwright install --with-deps chromium
npm run test:e2e
```

Integration and browser tests use a real PostgreSQL database, `checkout_test`.
They delete all its rows, so they refuse to run if the database name does not end
with `_test`. Run them one after the other, because they share this database.

Other checks: `npm run lint`, `npm run format:check`, `npm run typecheck`,
`npm run build`.

## Environment variables

| Variable | Needed for | Meaning |
|---|---|---|
| `DATABASE_URL` | app, migrations, seed | PostgreSQL connection |
| `TEST_DATABASE_URL` | tests | Test database. The name must end with `_test` |
| `LOG_LEVEL` | optional | Pino log level, `info` by default |

`.env.example` has safe values for local use. Docker Compose sets its own values
and does not need a `.env` file.

## Project structure

```
src/app/          pages and API routes
src/components/   UI components and cart hooks
src/server/       business logic: products, cart, pricing, orders, db, logger
src/lib/          shared by browser and server: Zod schemas, types, money
prisma/           schema, migrations, seed
tests/            unit, integration, e2e
```

API routes only read the input, call one function in `src/server`, and return the
result. `src/server` never imports Next.js, and an ESLint rule checks this. So the
business logic can be tested without a web server.

## API

| Method and path | Purpose |
|---|---|
| `GET /api/products` | Product list |
| `POST /api/cart/quote` | Current prices, stock and totals for a cart |
| `POST /api/orders` | Create an order. Needs an `Idempotency-Key` header (UUID) |
| `GET /api/orders/:id` | Order details |
| `POST /api/orders/:id/cancel` | Cancel an order and return its stock |
| `GET /api/health` | App and database status |

All API errors look like this:

```json
{ "error": { "code": "OUT_OF_STOCK", "message": "Only 2 left of Desk Lamp.", "details": {} } }
```

| Status | When |
|---|---|
| 400 | The input is not valid |
| 404 | The product or order does not exist |
| 409 | Not enough stock, the order is already cancelled, or the idempotency key was used for a different order |
| 500 | Unexpected error. The reason is only in the log |

The health check is the one exception. It answers 200 or 503 with
`{ "status", "database" }`.

## Main decisions

**Next.js for both sides.** One project, one language, and types that the browser
and the server share. The logic is separated from the framework, so it could move
to its own service later.

**Money is integer cents.** Decimal numbers like 0.1 are not exact in JavaScript.
One pure function, `calculateTotals`, is the only place that calculates totals.

**The cart lives in the browser.** Without a login there is no user to connect it
to. Only product IDs and quantities are saved. Prices come from the server each
time, because a saved price could be old or changed by the user.

**Orders copy the name and price of each product.** An order is a receipt. It must
not change when the product changes later.

**Stock is checked and reduced in one SQL statement.**

```sql
UPDATE "Product" SET stock = stock - 2
WHERE id = 7 AND stock >= 2
RETURNING id, name, "priceCents"
```

PostgreSQL locks the row. If two people buy the last item, the second one waits.
Then its `WHERE` is checked again with the new stock, and no row comes back.
Reading the stock first and writing it later would sell the item twice.

All products of an order are updated in one transaction, always in ID order. If
one is not available, everything is rolled back. The fixed order prevents
deadlocks. A `CHECK (stock >= 0)` in the database is the last line of defence.

**Order creation is idempotent.** The browser creates one random key per checkout
and sends the same key when it tries again. The server then returns the first
order. If two equal requests arrive at the same moment, one of them fails, either
on the unique key or because the other one took the last item. Its transaction is
rolled back, and it returns the order of the faster request. The same key with a
different cart is an error, so a missing order is never hidden.

**The race tests force a real race.** They lock the product row, start all
requests, wait until PostgreSQL reports that every one of them is blocked, and
then release the lock. See `competeForProduct` in `tests/integration/helpers.ts`.

## Assumptions

- Shipping costs $5.00 and is free from $100.00. The assignment has no shipping
  rule, so this one is ours.
- One currency (USD), no taxes, no payment. An order is confirmed at once.
- At most 99 of one product and 50 different products per order.

## Known limits

- There is no login. Anyone who has the link of an order can view and cancel it.
  The order ID is a random UUID, so it cannot be guessed.
- A price can change after the cart is shown and before the order is placed. The
  order uses the current price, and the confirmation page shows it.
- A product in the cart is not reserved. If someone else is faster, the checkout
  names the product and lets the customer fix the cart.
- Orders for the same product wait for each other. In a local test, 300 orders at
  once took about 2 seconds without errors. A much bigger sale would need a queue.
- Products that were ordered cannot be deleted, only set to stock 0.
- There is no rate limit.
- The checkout needs `localhost` or HTTPS, because browsers create secure random
  IDs only there.
- `npm audit` is clean because `package.json` overrides two packages (`mysql2`,
  `effect`) that only the Prisma command line tool uses.

## What I would improve next

1. Real payments, with a `PENDING` status and a time limit for unpaid orders
2. Send the total the customer saw, and ask again if the price has changed
3. Accounts, so that customers see only their own orders
4. A rate limit for orders, and pages for a bigger catalog
5. A smaller image for the migration job. It contains all development packages

**AWS idea.** Run the app image on ECS Fargate behind a load balancer that uses
`/api/health`, with PostgreSQL on RDS. Each deployment first runs the migration
image as a one-time task. The connection string comes from Secrets Manager, and
the JSON logs go to CloudWatch.

## Use of AI tools

I used AI tools throughout this project:

- **Claude (chat):** planning, comparing stack options, writing prompts and
  reviewing the agent's plan and final report.
- **Claude Code (in VS Code):** wrote most of the code, tests and docs, and made
  most of the commits locally from an agreed plan.

How I worked:

1. I gave the agent detailed requirements and asked for a plan before any code.
2. I reviewed and approved the plan. It covered the scope, database schema,
   stock handling and commit structure.
3. The agent built the project in phases and ran lint, type checks and tests
   along the way.
4. Before submitting, I ran the app with Docker, tested the full order flow in
   the browser and read through the main parts of the code.

One example: the first plan relied only on a unique key to stop duplicate
orders. The plan review found a problem. If the same request arrived twice for
the last item, the second one could get "out of stock" even though the order
existed. The final version looks up the key again after the failed transaction
rolls back, and a test covers this case.