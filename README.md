# Billora

An invoicing MVP preview built on this repository's existing vinext, React, Cloudflare Workers, BetterAuth and Drizzle/Neon setup.

## Run locally

```sh
npm install
npm run dev
```

Open the URL printed by Vite. To build the Cloudflare Worker, run `npm run build`. `npm run deploy` deploys via the repository's existing vinext Cloudflare configuration; check the Worker bindings and deployment target before deploying.

## What's implemented

- A responsive Billora homepage with feature sections, starter pricing copy and reserved YouTube embed areas.
- A responsive dashboard with Overview, Invoices, Clients, Reminders, Reports and Settings screens.
- In-browser demo invoice creation, GST/no-GST calculations, searchable clients and invoices, status filters and downloadable CSV reports.
- Shareable sample invoice pages with a browser print/save-as-PDF action.
- Human-reviewed WhatsApp reminder drafts; messages are never sent automatically.
- BetterAuth email sign-in/sign-up screens and the `/api/auth/*` route.
- A small global loading bar for ordinary full-page navigation.

## Data, authentication and payments — read before extending

- **No invoice/client database schema has been introduced.** The supplied BetterAuth schema (`db/auth-schema.ts`), connection (`db.ts`), Drizzle configuration and environment file are intentionally unchanged. Continue using the existing BetterAuth default schema; the user explicitly asked not to change database connectivity or schema.
- The supplied `db/schema.ts` contains no application tables. Dashboard invoices and clients are clearly labelled **demo/sample**; invoices persist in the **current browser's localStorage**. They do not sync between devices/accounts and are not production records. Do not treat demo paid statuses, revenue, or report numbers as verified financial data.
- The BetterAuth handler is mounted at `/api/auth/*`; email sign-in/create-account screens are wired to it. Its config explicitly reads `BETTER_AUTH_URL` as `baseURL` (and `BETTER_AUTH_SECRET` as its secret), which fixes the “Base URL is not set” warning when the setting has a valid URL. The Drizzle adapter receives the existing schema from `db/auth-schema.ts`. Earlier local runtime verification returned HTTP 200 from `GET /api/auth/get-session`; that tests only an empty session, **not actual account creation/login**. The dashboard is a demo workspace and is **not yet protected or scoped by the signed-in session**.
- Razorpay credentials are intentionally not wired into browser code. UPI/payments, subscription billing, reminder delivery, invoice storage per user, Cloudflare Cron, R2, PDF rendering and email delivery are **not connected**. Never expose Razorpay secrets in client components; add verified server-side payment/webhook routes after explicitly planning the needed data model.
- Plans and prices on the homepage are preview copy only. No subscription can be purchased. The UPI/sample invoice actions explicitly state that live payment is unavailable.
- `public/logo.png` is preserved untouched. The UI uses `public/logo-mark.png`, a derived transparent green mark extracted from the supplied logo so it stays visible on a light dashboard and marketing header.
- Update the **YouTube video placeholder** in `app/marketing-home.tsx` (`VideoPlaceholder`) for the landing page and `app/dashboard/dashboard-shell.tsx` (`VideoPlaceholder`) for the dashboard. Replace its accessible placeholder with your chosen YouTube embed/iframe.

## Handoff / next steps

1. Agree on and create any application-data schema/migrations with the project owner first. They explicitly instructed this implementation to preserve the existing default BetterAuth schema and avoid database changes; do not create tables or deploy a migration without that approval.
2. Once approved, implement an authenticated, owner-scoped invoice/client backend and progressively replace `lib/demo-data.ts`/browser-local demo storage. Verify session authorization on every mutation and public invoice token.
3. Before production deployment, set all declared Cloudflare Worker secrets in the deployment environment. Validate BetterAuth signup/login using the actual runtime `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET` and approved default auth tables. No database connection changes, schema edits or migrations are included here; do not apply any without explicit owner approval.
4. Add production invoice numbering, validated GST handling, QR generation and PDF output based on the confirmed schema.
5. Add server-only Razorpay order/subscription endpoints, signature-verified webhooks and idempotent paid-status updates. Treat the user's configured key IDs/secrets as credentials; keep secrets server-side.
6. Choose and configure an email/WhatsApp provider and Cloudflare Cron only after deciding consent, templates, retry behaviour and opt-out rules. Do not make the present preview send messages without user confirmation.
7. Configure business profile/logo upload and Cloudflare R2, replace homepage/dashboard video placeholders with your real YouTube URLs, then test, deploy and verify the production Worker and bindings.

## Environment variables and Cloudflare secrets

`cloudflare.config.ts` declares Cloudflare secret bindings for the supplied settings: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `RAZORPAY_MODE`, `RAZORPAY_LIVE_KEY_ID`, `RAZORPAY_LIVE_KEY_SECRET`, `RAZORPAY_TEST_KEY_ID`, and `RAZORPAY_TEST_KEY_SECRET`. These are **binding declarations (names only)**, not saved values.

- **Local development:** the existing, gitignored root `.env` provides local values for the Cloudflare Vite plugin; leave the real values there, never paste them into source code.
- **Production:** add the same names and their values as encrypted Worker **secrets** in Cloudflare’s dashboard/secret management before deployment; `.env` is local and is not uploaded.
- Do not also add `.dev.vars` unless you intentionally switch local Worker secrets to that provider—Cloudflare normally chooses either `.env` or `.dev.vars`.
- `BETTER_AUTH_URL` must be a valid public app URL (for local development, the URL of the local site). Do not print its value together with the other secret contents.
- React’s `eval() is not supported in this environment` is a **development-mode advisory** from React server components running inside Workers. React uses `eval` only for development stack-trace/debug help and does not use it in production mode; the message does not by itself indicate an app failure or a browser-side `eval()` vulnerability. Keep React in development mode for local debugging; verify the production build using `npm run build` instead of hiding the advisory.

Never put secret values in git, browser bundles, the config file, shell commands, logs, or this README.
