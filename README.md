# Cabillora

An invoicing MVP preview built on this repository's existing vinext, React, Cloudflare Workers, BetterAuth and Drizzle/Neon setup.

## Run locally

```sh
npm install
npm run dev
```

Open the URL printed by Vite. To build the Cloudflare Worker, run `npm run build`. `npm run deploy` deploys via the repository's existing vinext Cloudflare configuration; check the Worker bindings and deployment target before deploying.

## Backend setup

The dashboard now uses Postgres for persistence, so a configured database is required before signing in.

1. Add `DATABASE_URL`, `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL` to the gitignored root `.env` (see the environment-variables section below).
2. Ensure the BetterAuth tables exist in that database, then run `npm run db:push` to create the application tables (`business_settings`, `clients`, `invoices`). `npm run db:studio` opens Drizzle Studio for inspection.
3. Start the app with `npm run dev`, create an account, and open `/dashboard`. The first load creates a business-profile row; invoices and clients are then persisted per account.

API surface (all session-protected except the public invoice page):

| Route | Methods | Purpose |
| --- | --- | --- |
| `/api/workspace` | GET | Signed-in user's invoices, clients and settings |
| `/api/invoices` | GET, POST | List or create invoices (server-side numbering, client upsert) |
| `/api/invoices/[id]` | PATCH, DELETE | Update/delete one owned invoice |
| `/api/clients` | GET, POST | List or create clients |
| `/api/clients/[id]` | PATCH, DELETE | Update/delete one owned client |
| `/api/settings` | GET, PUT | Read/update the business profile and invoice defaults |

Public invoice links (`/invoice/<public_token>`) are readable without a session and expose only that invoice plus the sender's business profile.

## What's implemented

- A responsive Cabillora homepage with feature sections, starter pricing copy and reserved YouTube embed areas.
- An authenticated dashboard (Overview, Invoices, Clients, Reminders, Reports and Settings) whose invoices, clients and business profile are stored in Postgres (Neon) behind owner-scoped API routes.
- The dashboard is rebuilt with shadcn-style UI components (Base UI primitives, Tailwind and lucide icons). The New/Edit invoice dialog sends the selected status with the create/update payload, so an invoice created as **Paid** is stored and shown as Paid.
- Free is capped at 10 invoices per calendar month; hitting the limit opens the Upgrade dialog, and a verified Razorpay payment unlocks unlimited invoicing for 30 days.
- Typing a client name in the New/Edit invoice dialog suggests saved clients (with company/email context); picking one autofills the saved email and phone so repeat invoices are quick to prepare.
- Server-side invoice creation/numbering, GST/no-GST calculations, searchable clients and invoices, status filters and downloadable CSV reports.
- Public shareable invoice pages resolved by an unguessable token, with a browser print/save-as-PDF action.
- Human-reviewed WhatsApp reminder drafts; messages are never sent automatically.
- BetterAuth email sign-in/sign-up screens and the `/api/auth/*` route.
- A small global loading bar for ordinary full-page navigation.

## Data, authentication and payments — read before extending

- **Application tables live in `db/schema.ts`:** `business_settings`, `clients` and `invoices` (owner-scoped by `user_id`, a partial unique `(user_id, email)` for clients that only applies to non-empty emails, unique `(user_id, number)` for invoices, plus an unguessable `public_token` per invoice). Clients and invoices both store an optional `email` and an optional `phone`; either, both or neither may be provided, so contactless records are valid. The BetterAuth tables in `db/auth-schema.ts`, the connection in `db.ts` and `drizzle.config.ts` are unchanged. Apply the schema with `npm run db:push` against the configured `DATABASE_URL`.
- Keep the database connected while the dashboard is used: invoices, clients and settings are read from and written to Postgres through `/api/workspace`, `/api/invoices`, `/api/clients` and `/api/settings`. Every route requires a BetterAuth session and scopes reads/writes to the signed-in user. The dashboard route redirects to `/login` when there is no session. Invoice status can be chosen while creating an invoice (Paid, Pending, Overdue or Draft, default Pending), so past and already-paid records can be entered directly. The public invoice page uses the sender's business name, address, GSTIN, phone/email and uploaded logo. PDF output is still the browser print dialog. Invoice statuses are manual and the Pro entitlement is separate from invoice settlement, so reports are not reconciled financial records.
- The BetterAuth handler is mounted at `/api/auth/*`; email sign-in/create-account screens are wired to it. Its config explicitly reads `BETTER_AUTH_URL` as `baseURL` (and `BETTER_AUTH_SECRET` as its secret), which fixes the “Base URL is not set” warning when the setting has a valid URL. The Drizzle adapter receives the existing schema from `db/auth-schema.ts`. Earlier local runtime verification returned HTTP 200 from `GET /api/auth/get-session`; that tests only an empty session, **not actual account creation/login**. The dashboard is now protected by the signed-in session and every read/write is scoped to that user.
- **Razorpay billing is server-only.** The Free plan allows 10 invoices per calendar month (counted by `created_at` in UTC and enforced in `createInvoice`, which returns HTTP 403 with code `plan_limit`). `POST /api/billing/order` creates a ₹499 INR order, `/api/billing/verify` checks the `order_id|payment_id` HMAC signature plus order ownership and amount before calling `activatePro`, and `/api/billing/webhook` verifies `x-razorpay-signature` for asynchronous confirmation. A successful payment sets `business_settings.plan='Pro'` for 30 days (paying again extends it); expired Pro falls back to Free automatically. Keys and the webhook secret are read from Worker secrets through `process.env`; never ship them to the browser. The Razorpay checkout script is loaded on demand and the browser only receives the public key id, order id and amount.
- **Caching uses Upstash Redis over its REST API** (`lib/cache.ts`, no SDK): `getPublicInvoice` is cached for 3 minutes and `getOrCreateSettings` for 30 seconds. Cache keys are namespaced per public token / user id. Invoice create/update/delete, settings saves, logo upload/removal and Pro activation invalidate the relevant keys, so users see their own writes immediately. If `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN` are missing or Upstash is unreachable, every helper fails open and the app reads Postgres directly.
- The homepage and Upgrade dialog now share the same pricing: Free is 10 invoices/month and Pro is ₹499 for 30 days. Pro can be renewed from the Upgrade dialog; no auto-renewal or yearly plan is sold.
- `public/logo.png` is preserved untouched. The UI uses `public/logo-mark.png`, a derived transparent green mark extracted from the supplied logo so it stays visible on a light dashboard and marketing header.
- **Business logo upload:** the Settings page accepts a PNG/JPG/WebP file up to 2 MB. `POST /api/upload/logo` validates the file, stores it in Cloudflare R2 at `logos/<userId>/<uuid>.<ext>` using AWS Signature V4 (Web Crypto, no SDK), sets the object to cache publicly, and saves the returned public URL in `business_settings.logo_url`. The public invoice page renders that logo next to the business name. Removing the logo from Settings clears the URL. R2 is optional: without its secrets the rest of the app keeps working and Settings explains that storage is not configured.
- Update the **YouTube video placeholder** in `app/marketing-home.tsx` (`VideoPlaceholder`) for the landing page and `app/dashboard/dashboard-workspace.tsx` (`VideoPlaceholder`) for the dashboard. Replace its accessible placeholder with your chosen YouTube embed/iframe.

## Handoff / next steps

1. Run `npm run db:push` once against the intended database to create or update `business_settings` (now including `plan`, `plan_expires_at` and `razorpay_payment_id`), `clients` and `invoices`. The BetterAuth tables are expected to already exist; this schema does not modify them.
2. Build the authenticated, owner-scoped invoice/client backend that previously lived in demo files. The old `app/dashboard/dashboard-shell.tsx`, `app/invoice/[id]/invoice-document.tsx` and `lib/demo-data.ts` are now unused leftovers; remove them once you are happy with `app/dashboard/dashboard-workspace.tsx` and `app/invoice/[id]/invoice-paper.tsx`.
3. Before production deployment, set all declared Cloudflare Worker secrets in the deployment environment, including `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` so the public invoice and settings caches work in production. Validate BetterAuth signup/login using the actual runtime `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET` and the auth tables. Keep secrets out of the repository.
4. Add production invoice numbering, validated GST handling, QR generation and PDF output based on the confirmed schema.
5. Configure Razorpay: set `RAZORPAY_MODE` (`test` or `live`), the matching key id/secret pair, and `RAZORPAY_WEBHOOK_SECRET`. Add `https://<your-worker-domain>/api/billing/webhook` in the Razorpay dashboard with the `payment.captured` and `order.paid` events enabled. Test the full flow with Razorpay test keys and a test UPI/card before switching `RAZORPAY_MODE=live`.
6. Choose and configure an email/WhatsApp provider and Cloudflare Cron only after deciding consent, templates, retry behaviour and opt-out rules. Do not make the present preview send messages without user confirmation.
7. Configure Cloudflare R2 for logo uploads: set `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME` and `R2_PUBLIC_URL` as Worker secrets, enable public access (or a custom domain) on the bucket, and make sure `R2_PUBLIC_URL` points at it. Then replace homepage/dashboard video placeholders with your real YouTube URLs, test the upload + public invoice page end to end, deploy and verify the production Worker and bindings.

## Environment variables and Cloudflare secrets

`cloudflare.config.ts` declares Cloudflare secret bindings for the supplied settings: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `RAZORPAY_MODE`, `RAZORPAY_LIVE_KEY_ID`, `RAZORPAY_LIVE_KEY_SECRET`, `RAZORPAY_TEST_KEY_ID`, `RAZORPAY_TEST_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL`, `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. These are **binding declarations (names only)**, not saved values.

- **Local development:** the existing, gitignored root `.env` provides local values for the Cloudflare Vite plugin; leave the real values there, never paste them into source code.
- **Production:** add the same names and their values as encrypted Worker **secrets** in Cloudflare’s dashboard/secret management before deployment; `.env` is local and is not uploaded.
- Do not also add `.dev.vars` unless you intentionally switch local Worker secrets to that provider—Cloudflare normally chooses either `.env` or `.dev.vars`.
- `BETTER_AUTH_URL` must be a valid public app URL (for local development, the URL of the local site). Do not print its value together with the other secret contents.
- React’s `eval() is not supported in this environment` is a **development-mode advisory** from React server components running inside Workers. React uses `eval` only for development stack-trace/debug help and does not use it in production mode; the message does not by itself indicate an app failure or a browser-side `eval()` vulnerability. Keep React in development mode for local debugging; verify the production build using `npm run build` instead of hiding the advisory.

Never put secret values in git, browser bundles, the config file, shell commands, logs, or this README.
