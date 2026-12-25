# Aarupadai Exports — Cutting Backend (Cloudflare Workers + D1)

REST API and SQLite/D1 schema powering the Cutting module (`Overview`, `Create cutting job`, `View job`, and `Cutting issued voucher`).

## Schema (`migrations/0001_initial_schema.sql`)

- **`job_order_sequences`** — Yearly auto-increment counter (`CUT-2026-0001`, `CUT-2026-0002`, ...)
- **`cutting_job_orders`** — Main cutting order record with `CHECK` constraints for dates (`completion_date >= order_date`), 10-digit `contact_no`, positive `fabric_width`/`pcs_rate`/`total_pcs`/`total_amount`, and consistent `status` ↔ `voucher_issued_at`
- **`cutting_job_items`** — Normalized cutting detail rows (`ON DELETE CASCADE`)
- **`cutting_job_events`** — Immutable audit trail (`CREATED`, `UPDATED`, `VOUCHER_ISSUED`, `VOUCHER_REOPENED`)

## Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/api/health` | Worker & D1 connectivity check |
| `GET` | `/api/cutting/summary?date=YYYY-MM-DD` | Overview counts & today's jobs (defaults to IST today) |
| `GET` | `/api/cutting/next-job-no?year=2026` | Preview next auto-generated `Job No` |
| `GET` | `/api/cutting/jobs/facets` | Distinct values for Search autocomplete |
| `GET` | `/api/cutting/jobs` | Filter by `q`, `piNo`, `articleNo`, `colour`, `status`, `orderDate`, `limit`, `offset` |
| `POST` | `/api/cutting/jobs` | Create job (server assigns `Job No` & computes `totalPcs`/`totalAmount`) |
| `GET` | `/api/cutting/jobs/:jobOrderNo` | Full job details, line items, audit events, and Stitching handoff URL |
| `PUT` | `/api/cutting/jobs/:jobOrderNo` | Update job (preserves `voucherIssuedAt` & `createdAt`) |
| `DELETE` | `/api/cutting/jobs/:jobOrderNo` | Delete job (cascades items & events) |
| `POST` | `/api/cutting/jobs/:jobOrderNo/issue` | Confirm & issue voucher |
| `POST` | `/api/cutting/jobs/:jobOrderNo/unissue` | Reopen confirmed voucher back to pending |
| `GET` | `/api/cutting/jobs/:jobOrderNo/voucher` | Printable A4 voucher payload + Stitching handoff URL |

## Local Development & Verification

```powershell
cd backend
npm install
npm run types             # Generate worker-configuration.d.ts from wrangler.jsonc
npm run db:migrate:local  # Apply D1 schema locally
npm run db:seed:local     # (Optional) Load sample orders
npm run check             # types + typecheck + Vitest Workers runtime tests
npm run dev               # Start API at http://localhost:8787
```

When the dev server is running, inspect local D1 tables, logs, and traces at:
`http://localhost:8787/cdn-cgi/local/explorer`

## Production Deployment

1. Create a D1 database: `npx wrangler d1 create aarupadai-cutting-db`
2. Replace `database_id` in `wrangler.jsonc` with the returned ID.
3. Update `vars.ALLOWED_ORIGINS` in `wrangler.jsonc` with your frontend origin(s).
4. Apply remote migration: `npx wrangler d1 migrations apply aarupadai-cutting-db --remote`
5. Deploy: `npx wrangler deploy`
