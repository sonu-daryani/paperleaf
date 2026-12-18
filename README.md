# Paperleaf

Stock, requisition and payment tracking for a book and magazine distributor. HQ buys from vendors, sub-centres order from HQ, and branches order from their sub-centre. Each step is a requisition that the receiving side acknowledges, and stock and payment totals follow from the completed ones.

| Part | Stack |
| --- | --- |
| `frontend/` | React 19, Vite, Tailwind, MUI, Redux Toolkit |
| `api/` | NestJS 11, Prisma 6, PostgreSQL, JWT cookies |

The catalogue is seeded with 26 public-domain books and invented magazines.

## Run locally

You need Node 22 and a Postgres database (a free Neon project works).

```bash
cd api
cp .env.example .env          # fill in DATABASE_URL, DIRECT_URL, SECRET_KEY
npm install
npm run db:push
npm run db:seed
npm run build && npm start    # http://localhost:8001

cd ../frontend
cp .env.example .env
npm install
npm run dev                   # http://localhost:5173
```

Sign in with `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` from `api/.env`.

## Deploy

Both folders are separate Vercel projects. Set `DATABASE_URL`, `DIRECT_URL`, `SECRET_KEY`, `CORS_ORIGINS` (the frontend URL) and `ENVIRONMENT=production` on the API project, and `VITE_API_BASE_URL` on the frontend project.

## Roles

Users belong to a branch, a sub-centre, or neither (HQ). That assignment decides which requisitions, stock returns and payments they can see and which side of a flow they can act on.
