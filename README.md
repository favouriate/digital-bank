# OpenPay

OpenPay is a digital banking portfolio frontend. Registration and login use the external OpenPay API. Banking workflows use typed demo services.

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

Set `OPENPAY_API_URL` to the backend origin in `.env.local` to use another host or port. Set it before `npm run build` in deployment because Next.js generates rewrites at build time.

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
- The login response supplies the account identity to an in-memory TanStack Query cache. Reloading the app or reaching the access-token expiry requires signing in again. Sign out clears frontend state. The API has refresh and revocation endpoints. This frontend slice uses login and registration.
- Password recovery, PIN checks, exchange rates, transfer settlement, and support submissions are demo flows. The client-side route gate controls UI access. Server authorization is required for future banking API calls.
- Social authentication controls are demonstrative and report that the feature is unavailable.

## Future API integration

Implement real API adapters behind the existing feature service contracts. Do not move secrets or authoritative banking rules into the browser. Normalize API errors in services, keep remote state in TanStack Query, preserve query-key invalidation after mutations, and keep Zustand limited to transient client state.
