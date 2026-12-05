# OpenPay

OpenPay is a digital banking portfolio frontend. Registration, login, session restoration, refresh, and sign-out use the external OpenPay API. Banking workflows use typed demo services.

The project does not contain a backend or process real payments. Browser storage keeps the demo ledger and UI preferences.

## Technology

- Next.js App Router, React, and strict TypeScript
- Tailwind CSS and shadcn/ui primitives
- TanStack Query for server-like state and cache synchronization
- Zustand for temporary transfer workflow state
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
| `OPENPAY_APP_ORIGIN` | Exact public HTTPS origin of the frontend, with no trailing slash. Used to validate the Origin header on session requests. |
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

The primary product routes are `/`, `/transfers`, `/transactions`, `/transactions/[id]`, `/settings`, and `/support`. Authentication routes are `/login`, `/register`, and `/forgot-password`. `/activity`, `/analytics`, `/invoices`, `/messages`, and `/wallets` are intentional placeholder pages retained for existing links.

## Architecture

Routes remain thin and compose feature-owned views from `src/features`. Interactive views call TanStack Query hooks, which call stable service modules; Auth services call the external API through same-origin rewrites. Banking services delegate to typed mocks. Presentation components do not import mock datasets directly. A future backend should replace service implementations while retaining the hooks and UI-facing domain contracts.

TanStack Query owns dashboard, transaction, profile, recipient, destination, and support data. Zustand owns only the in-progress transfer draft. The canonical demo account is stored as USD cents; transfers retain their original amount and currency while settlement is calculated separately in USD.



## Demo storage and limitations

- `sessionStorage` holds the display preference and versioned demo ledger for the current tab.
- `localStorage` may retain the remembered login email and theme preference.
- The browser stores an opaque session cookie. TanStack Query caches only identity and access expiry. Reloading checks the server-side session, which calls the API profile endpoint and rotates the refresh token when needed. Sign-out revokes the refresh token and clears the local session.
- Password recovery, PIN checks, exchange rates, transfer settlement, and support submissions are demo flows. The client-side route gate controls UI access. Server authorization is required for future banking API calls.
- Social authentication controls are demonstrative and report that the feature is unavailable.

## Future API integration

Implement real API adapters behind the existing feature service contracts. Do not move secrets or authoritative banking rules into the browser. Normalize API errors in services, keep remote state in TanStack Query, preserve query-key invalidation after mutations, and keep Zustand limited to transient client state.
