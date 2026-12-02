# Hotel PMS — Frontend

A property management system UI for a 120-room resort: front desk, reservations,
billing, accounting, HR, housekeeping, maintenance, POS and inventory in one app.

The backend is still being built, so the app ships with a seeded in-memory API.
Every service call goes through the same function whether it hits the mock or a
real server, so switching over is a config change, not a rewrite.

## Running it

Needs Node 22.12 or newer.

```bash
cd hotel-frontend
npm install
npm run dev
```

Open http://localhost:5173 and pick any demo account on the login screen
(password `demo1234`). Each role sees a different menu and set of actions:

| Role | Email |
|---|---|
| General manager | selin.aydin@kestrelbay.example |
| Front office manager | kerem.dogan@kestrelbay.example |
| Receptionist | merve.celik@kestrelbay.example |
| Housekeeping supervisor | ayse.yildiz@kestrelbay.example |
| Accountant | burcu.sahin@kestrelbay.example |
| HR manager | tolga.arslan@kestrelbay.example |

## Scripts

| Command | |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Type-check and production build |
| `npm test` | Vitest, once (`npm run test:watch` to keep it running) |
| `npm run lint` | oxlint |
| `npm run typecheck` | `tsc -b` without building |
| `npm run format` | Prettier |
| `npm run i18n:check` | Fails if locale files drift apart |

CI runs all of the above on every push and pull request.

## Stack

React 19, TypeScript (strict), Vite, Tailwind CSS v4, React Router v7,
TanStack Query, Zustand, React Hook Form + Zod, Recharts, i18next.

## How it's put together

```
hotel-frontend/src/
  api/
    endpoints.ts    every URL the backend has to serve
    http.ts         axios instance, token refresh, mock switch
    services/       one module per domain
    mock/           seeded fake database
  app/              router, providers, navigation tree
  components/       ui primitives, layout, charts
  features/         one folder per module, pages live here
  i18n/ locales/    i18next setup and tr / en / ru resources
  lib/              formatting, status labels, helpers
  store/            auth and UI state (zustand)
  types/            domain models, the source of the API contract
```

Some decisions worth calling out:

**The API contract lives in the frontend.** `endpoints.ts` and `types/` are what
the backend implements against. Services never shape data for display; they
return codes (`room_occupied`, `roomRevenue`) and the UI translates them.

**One `request()` for mock and real.** Each service passes an axios config plus
an optional mock factory. With `VITE_USE_MOCK=false` the factory is ignored and
the config is sent as-is, so the mock can't quietly diverge from the real call
signature.

**Server state in React Query, client state in Zustand.** Nothing fetched from
the API is copied into a store. Zustand holds only the session and UI prefs.

**Translations load per namespace.** Each module has its own namespace and Vite
splits every language/namespace pair into its own chunk, so a page downloads
only the strings it uses. `npm run i18n:check` compares every locale against
Turkish and exits non-zero on missing or extra keys.

**Pages never touch the mock directly.** Stat cards, nav badges, search and
notifications all come from service calls (`/…/summary`, `/search`), so the same
components work unchanged against a real API.

**Shared reference data is defined once.** Rooms, room types, rate plans and
the like are `queryOptions` in `api/queries.ts`. Mutations invalidate the
query roots they affect rather than the whole cache; night audit is the one
exception because it rolls the business date.

**Permissions are enforced at the route level.** Each route group sits behind a
`RequirePermission` guard, and the sidebar hides entries the current role
can't open, so a user never sees a link that leads to a 403.

## Testing

Vitest with Testing Library on happy-dom. Tests run against the same mock
layer the app uses, with English strings loaded eagerly so components render
without Suspense. The http client is tested with MSW, including the case of
several requests hitting a 401 at once and sharing a single token refresh.

```bash
npm test
```

## Known trade-offs

- Tokens are kept in `localStorage`. Fine for a demo; a production build should
  move the refresh token to an httpOnly cookie set by the backend.
- The mock database is regenerated from a fixed seed on every page load, so
  changes don't survive a refresh.
- Seed data (guest names, notifications, room type names) is Turkish on
  purpose: it's data, not UI copy, and the backend owns it.

## Pointing at a real backend

```bash
cp .env.example .env
# VITE_USE_MOCK=false
# VITE_API_BASE_URL=/api/v1
# VITE_PROXY_TARGET=http://localhost:4000
```

The dev server proxies `/api` to `VITE_PROXY_TARGET`.
