# OpenPay

OpenPay is a digital banking frontend backed by the OpenPay API. Authentication, wallet balances, wallet activity, wallet-to-wallet transfers, and funding status use the external API. The current funding provider simulates deposits and does not collect real payments.

## Technology

- Next.js App Router, React, and strict TypeScript
- Tailwind CSS and shadcn/ui primitives
- TanStack Query for server state and cache synchronization
- React Hook Form and Zod for forms and validation
- Jest and Testing Library for automated tests

## Run locally

Requirements: Node.js 20 or newer and npm.

```bash
npm install
npm run dev -- --port 3100
```

Run the API from `openpaybackredo/fitech-api` using its README. The API defaults to port 3000 and serves `/v1` endpoints. Open http://localhost:3100 for the frontend. Register an account before logging in.

For local testing, point `OPENPAY_API_URL` in `.env.local` to the API origin and keep it separate from the Next.js port. The auth session store defaults to Redis on localhost port 6379 in development. Use the Redis service from the backend Compose stack.

### Deploying authentication

Set these variables on the Next.js server:

| Variable | Purpose |
| --- | --- |
| `OPENPAY_API_URL` | Origin of the NestJS API. Set it at build time for the registration rewrite and at runtime for login, session, and logout handlers. |
| `OPENPAY_APP_ORIGIN` | Exact public HTTPS origin of the frontend, with no trailing slash. Used to validate the Origin header on production session requests. Development uses the current frontend origin. |
| `OPENPAY_SESSION_REDIS_URL` | Shared Redis connection URL for all frontend replicas. Use a private, access-controlled Redis deployment with TLS and a session-only ACL. |

Serve the frontend over HTTPS. The production session cookie uses the `__Host-` prefix, HttpOnly, Secure, and SameSite=Lax. Next.js holds backend tokens in Redis for an absolute maximum of seven days. Use a Redis deployment that prevents loss or rollback of acknowledged session writes during failover. If rotation times out or its outcome is uncertain, that session requires signing in again. The auth routes send `Cache-Control: no-store`; configure the deployment proxy to preserve it.

## Commands

```bash
npm run dev        # development server
npm test           # Jest suite
npx tsc --noEmit   # TypeScript validation
npm run lint       # ESLint
npm run build      # production build
npm start          # serve a completed production build
```

TypeScript 7.0.2 is retained as the compiler through `@typescript/native`. TypeScript 6 is installed side-by-side as the compatibility API required by ESLint and other JavaScript-based tooling during the TypeScript 7 transition.

## Application routes

The primary routes are `/`, `/wallets`, `/transfers`, `/transactions`, `/add-money`, and `/settings`. Authentication routes are `/login` and `/register`. Support, analytics, invoices, and messages currently display unavailable states.

## Architecture

Route components compose feature views. TanStack Query manages authenticated API data and refreshes wallet queries after successful funding or transfers. The dashboard and transaction history use the wallet ledger. In-flight transfer retries use session storage, while the browser cookie holds only the opaque session identifier. The Next.js server keeps backend credentials in Redis and proxies authenticated requests.
