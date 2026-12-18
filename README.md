# Paperleaf

Stock, requisition and payment tracking for a book and magazine distributor with three tiers: HQ, sub-centres and branches. HQ buys from vendors, sub-centres order from HQ, branches order from their sub-centre. Every transfer is a requisition the receiving side has to acknowledge, and stock and payment totals are worked out from the completed ones.

**Live demo:** https://paperleaf-app.vercel.app (pick a role on the login page, no sign-up needed)

![Choosing a demo role and signing in](docs/demo-login.gif)

## Try it

Every demo account uses the password `Demo@1234`. The login page has a button for each role that fills the form for you.

| Role | Email | What it can do |
| --- | --- | --- |
| Superadmin | demo.admin@paperleaf.test | Everything, including users, roles and masters |
| HQ | demo.hq@paperleaf.test | Stock in from vendors, acknowledge sub-centre requests |
| Sub-centre | demo.subcentre@paperleaf.test | Order from HQ, fulfil branch orders, return stock |
| Branch | demo.branch@paperleaf.test | Order from its sub-centre, return stock |

The demo data is shared and public, so don't enter anything real. The seed also adds about 90 days of requisitions and payments, so the dashboard charts have something to show, and a sub-centre request is waiting for HQ to acknowledge.

A good path: sign in as **HQ**, open Transactions > Requisitions and acknowledge the pending request, dispatch it and mark it delivered. Then sign in as **Sub-centre** and confirm receipt, order from the sub-centre as **Branch**, and watch the numbers move on the Stock Summary and Payment Summary reports.

![HQ tour: products, requisitions, stock, payments, directory, users](docs/hq-tour.gif)

### Dashboard

The dashboard has eight KPI cards that show the change against the previous period, plus charts for requisition activity, status mix, payments, order flows, top products, sales by category and lowest stock. Use the 7D, 30D, 90D and 1Y buttons to change the range. Cards and status slices open the matching filtered list. Each role sees its own numbers: HQ sees everything, a sub-centre or branch sees its own.

![Dashboard: switching ranges, the count and value views, and the status chart](docs/dashboard-tour.gif)

## Screenshots

| | |
| --- | --- |
| ![Login with demo accounts](docs/login.png)<br>Login, with one-click demo roles | ![HQ dashboard](docs/hq-dashboard.png)<br>HQ dashboard with KPIs and charts |
| ![Product catalogue](docs/products.png)<br>Catalogue of 26 books and magazines | ![Requisitions list](docs/requisitions.png)<br>Requisitions with their status |
| ![Stock summary](docs/stock-summary.png)<br>Stock summary per entity and product | ![Payment summary](docs/payment-summary.png)<br>Payment summary: initiated, received, pending |
| ![Branch ordering](docs/branch-products.png)<br>A branch adding titles to its cart | ![Sub-centre requisitions](docs/subcentre-requisitions.png)<br>The sub-centre's view of its requisitions |
| ![Directory](docs/directory.png)<br>Directory of zones, sub-centres and branches | ![Mobile](docs/mobile-dashboard.png)<br>Phone layout |

## How a requisition moves

```
draft -> pending_ack_request_to -> in_progress -> dispatch -> in_transit -> delivered
                                                                              |
                                                          pending_ack_receive -> completed
```

- A branch orders from its sub-centre. A sub-centre orders from HQ. HQ can also record stock coming in from a vendor, which is completed straight away.
- The receiving side acknowledges the request. If it doesn't have the stock, the acknowledgement is refused and lists the short items.
- When the sender confirms receipt the requisition is completed and the stock counts for the buyer.
- Stock returns work the other way (branch to sub-centre, sub-centre to HQ) and only count once acknowledged. A return can't be larger than the stock held.
- Payments are logged as payments out from a sub-centre or branch toward its recipient and count once the recipient acknowledges them. The payment summary shows sales initiated, received and pending, less returned stock.

Which entity a user belongs to decides everything they can see and do. A user assigned to a branch acts as that branch, one assigned to a sub-centre acts as that sub-centre, and one with neither acts as HQ.

## Stack

| Part | Tech |
| --- | --- |
| `frontend/` | React 19, TypeScript, Vite, Tailwind 4, MUI, Redux Toolkit, React Hook Form and Zod |
| `api/` | NestJS 11, Prisma 6, PostgreSQL, JWT in HTTP-only cookies, bcrypt |
| Hosting | Vercel for both apps, Neon for Postgres |

The API has about 110 routes under `/api/v1`: auth, users, roles and permissions, locations (countries, states, districts, postal codes), the directory (zones, sub-centres, branches), vendors, the catalogue, requisitions, stock returns, the payment ledger, dashboard analytics, uploads and support tickets. Errors share one shape, `{ "success": false, "error": { "code", "message", "details" } }`, and lists come back as `{ items, total, page, total_pages, page_size }`. Access is checked per route with permission names like `requisition:write` or `stock_return:read`.

## Project layout

```
api/
  prisma/schema.prisma     23 models, snake_case columns, soft delete
  prisma/seed.ts           permissions, roles, locations, catalogue, demo data
  src/auth/                login, refresh, guard, permission decorators
  src/crud/                generic controller factory for the master tables
  src/modules/             requisitions, stock-returns, payment-ledger, analytics, vendors, catalogue, users, roles
frontend/
  src/features/            auth and other redux slices
  src/pages/               one file per screen
  src/components/          atoms, molecules, layout
  public/covers/           generated SVG covers for the seeded books
docs/                      screenshots and GIFs used in this README
```

## Run it locally

You need Node 22 and a Postgres database. A free Neon project works, or any local Postgres.

```bash
cd api
cp .env.example .env            # set DATABASE_URL, DIRECT_URL, SECRET_KEY and the seed passwords
npm install
npm run db:push                 # create the tables
SEED_DEMO=true npm run db:seed  # permissions, roles, catalogue and the demo accounts
npm run build && npm start      # http://localhost:8001

cd ../frontend
cp .env.example .env
npm install
npm run dev                     # http://localhost:5173
```

`SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` create a separate superadmin that isn't one of the public demo accounts. Leave `SEED_DEMO` off to skip the demo accounts.

### API environment

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres connection string (the pooled one on Neon) |
| `DIRECT_URL` | Direct connection used by Prisma for schema changes |
| `SECRET_KEY` | Signs the JWTs |
| `CORS_ORIGINS` | Comma-separated frontend origins |
| `ENVIRONMENT` | `production` turns on secure cookies |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | Admin account created by the seed |
| `SEED_DEMO`, `SEED_DEMO_PASSWORD` | Add the four demo accounts and sample stock |

### Frontend environment

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | API address in development. Leave empty in production and proxy `/api` instead |
| `VITE_SHOW_DEMO_ACCOUNTS` | Set to `false` to hide the demo buttons on the login page |

## Deploy

Both folders are separate Vercel projects. The API project uses `api/vercel.json` and a small entry file that boots Nest once per cold start. The frontend project proxies `/api/*` to the API in `frontend/vercel.json`, which keeps the login cookies on one origin. Set the API variables above on the API project and run `npm run db:push` against the production database once.

## Notes on the data

The 26 titles are public-domain books plus invented magazines, and the covers are generated SVGs. The UI uses Tabler, Phosphor and Font Awesome icons, all vendored under `frontend/public/assets/vendor`.
