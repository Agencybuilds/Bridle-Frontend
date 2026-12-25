# Bridle Frontend

[![CI](https://github.com/Bridle-Stellar/Bridle-Frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/Bridle-Stellar/Bridle-Frontend/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**Live demo:** https://bridle-stellar.github.io/Bridle-Frontend/ (sample
data only; no wallet or backend is connected. See [Demo mode](#demo-mode).)

The human-facing dashboard for **Bridle**: parental controls for an
autonomous AI agent's crypto wallet on Stellar. This is the only one of
Bridle's three repos a human looks at directly — it shows what an agent
has spent, what it's allowed to spend, and lets the owner change those
limits, signing every change with their own wallet.

See the [glossary](docs/GLOSSARY.md) for plain-language explanations of
terms used in the dashboard.

It talks to **Bridle Backend** for all reads (transaction history,
spend summary, stats) and for building unsigned policy-change
transactions; it never calls Soroban RPC directly except to submit a
transaction Bridle Backend already built and the owner has just signed
with Freighter.

## Part of Bridle

Bridle is three repos:

- [**Bridle-Contract**](https://github.com/Bridle-Stellar/Bridle-Contract): the Soroban
  contract that holds the owner's guardrails and is the source of truth for every spend check.
- [**Bridle-Backend**](https://github.com/Bridle-Stellar/Bridle-Backend): the relayer
  that checks each agent payment against the contract before forwarding it, plus the API
  this dashboard reads from and the client SDK agents use.
- **Bridle-Frontend** (this repo): the owner's dashboard for watching spend and changing
  policy, with every change signed in Freighter.

## Screens

- **Connect** — Freighter wallet connect. First-time owners land in a
  short guided setup (daily cap, per-call max, one approved destination,
  emergency-stop state) instead of a blank dashboard.
- **Overview** — the three things an owner checks first: how much has
  been spent today vs. the daily cap, whether the emergency stop is on or
  a payment was just blocked, and a compact recent-activity feed. It also
  splits today's approved spend by agent, against the cap they share.
  Bridle Backend has no per-agent totals, so the dashboard adds up one
  page of today's approved payments (its 200-row maximum); when there are
  more, the card says its totals may be low.
- **Transactions** — the full paginated history with filters (status,
  destination, date range), a spend-over-time chart, and rejection
  reasons written in plain language. A payment blocked by a limit, the
  allowlist or the emergency stop has a shortcut ("Raise per-call max →")
  that opens the Policy screen with the change filled in. It still shows
  old → new and waits for the owner to sign; a shortcut never signs.
  **Export CSV** downloads every transaction matching the current filters
  (up to 5,000 rows; it says so if there are more): UTC timestamps, status,
  the amount as an exact decimal plus the raw on-chain integer, and the
  rejection reason. The file is built in the browser.
- **Policy** — edit the daily cap, per-call max, and the destination
  allowlist, and toggle the emergency stop. Every change shows old → new
  before it asks for a signature.
- **Settings** — registered agent address(es), session (disconnect),
  network info, and alerts. An in-app alert appears on every screen when
  today's spend reaches a chosen share of the daily cap (80% by default,
  or off), and when the emergency stop is turned on or off, including
  changes made elsewhere since the dashboard was last open. Alerts show
  only while the dashboard is open; there is no email or push.

## Screenshots

Captured from the demo build with `npm run screenshots`. **All screenshots
show demo data**, not a real wallet or backend.

| Overview (demo data) | Transactions (demo data) |
| --- | --- |
| ![Overview screen with today's spend against the daily cap, the most recent blocked payment, and recent activity. Demo data.](docs/screenshots/overview.png) | ![Transaction history with a spend-over-time chart, filters, and plain-language rejection reasons. Demo data.](docs/screenshots/transactions.png) |
| **Policy: old → new confirm step (demo data)** | **Emergency stop on (demo data)** |
| ![Policy screen with the confirm dialog showing the daily cap changing from 100 XLM to 150 XLM before signing. Demo data.](docs/screenshots/policy-confirm.png) | ![Overview with the red "Emergency stop is ON" banner. Demo data.](docs/screenshots/emergency-stop.png) |

## Setup

Requires Node.js 22.12 or newer.

```bash
npm install
cp .env.example .env
# edit .env — see below
npm run dev
```

### Devcontainer

In VS Code, choose **Reopen in Container**. The container pins Node.js to
22.12.0 and installs Chromium for the Playwright version in
`package-lock.json` (currently 1.63.0); `npm ci` runs when the container is
created. When updating Playwright, update the version in
`.devcontainer/Dockerfile` to match the lockfile and rebuild the container.

### Pointing at Bridle Backend

Set `VITE_BRIDLE_API_URL` in `.env` to a running Bridle Backend instance
(defaults to `http://localhost:8000`). See that repo's README for how to
run it locally.

Bridle Backend 0.2.0 and later require an API key for the transaction
history (`/transactions/*`). Set `VITE_BRIDLE_API_KEY`; the dashboard
sends it as `X-API-Key`. **The key is built into the JavaScript bundle,
so anyone who can load the dashboard can read it.** Ask the operator for
a key issued to the dashboard alone, so it can be revoked without
affecting agents, and keep a build with a key on a private URL. For a
public dashboard, put `/transactions/*` behind your own server instead
(Bridle Backend's handoff notes say the same). `GET /policy` and the
unsigned `POST /policy/*` builders need no key. Error messages include
the backend's `X-Request-ID` so it can be found in the backend logs.

| Bridle Frontend | Bridle Backend | Notes |
|---|---|---|
| before 0.2.0 | 0.1.0 | No API key, no `GET /policy` (policy shown as "can't confirm"). |
| 0.2.0 | 0.1.0, 0.2.0 | 0.2.0 needs `VITE_BRIDLE_API_KEY`. Policy is read with `?fresh=true` after each signed change. | `VITE_SOROBAN_RPC_URL` and `VITE_STELLAR_NETWORK_PASSPHRASE`
must match Bridle Backend's `SOROBAN_RPC_URL` / `NETWORK_PASSPHRASE` — a
mismatch shows a "wrong network" warning instead of silently signing a
transaction for the wrong chain.

### Network safety

The dashboard signs for exactly one network: the one named by
`VITE_STELLAR_NETWORK_PASSPHRASE` (testnet by default).

- The header always shows it as a **TESTNET** / **MAINNET** chip. MAINNET
  is styled as a caution, because changes there affect real funds.
- Every confirm step before a signature says which network it signs on.
- If Freighter is on any other network, the chip turns red and names both
  networks, and signing is blocked with a plain explanation.
- The check runs again right before Freighter signs, against Freighter's
  *live* network (it can change mid-session) and against the network
  Bridle Backend built the transaction for (`src/lib/policyTx.ts`).

### Demo mode

```bash
npm run dev:demo     # dev server with sample data
npm run build:demo   # what the live demo deploys
```

Demo mode is a build-time flag (`VITE_DEMO_MODE=true`, set by
`.env.demo`). It replaces Bridle Backend with an in-memory mock
(`src/demo/mockBackend.ts`), "connects" a made-up address instead of
Freighter, and applies policy changes to the mock instead of signing or
submitting anything. Every screen shows a permanent **Demo data** banner,
and normal builds don't include the demo code at all.

The demo answers `GET /policy` the way Bridle Backend 0.2.0 does, and
its transaction list includes one sample x402 payment.

The `Deploy demo` workflow publishes `main` to GitHub Pages.

### Wallet requirements

- The [Freighter](https://www.freighter.app/) browser extension, installed
  and unlocked.
- Freighter's selected network must match `VITE_STELLAR_NETWORK_PASSPHRASE`
  above (testnet by default).
- The connected account must be the policy's **owner** to make policy
  changes — Policy and Settings pages will build valid transactions for
  any connected address, but the contract itself rejects owner-only calls
  from anyone else at submission time.

## Known gaps

*Last checked 2026-12-05 against Bridle Backend 0.2.0 (`docs/FRONTEND_HANDOFF.md`).*

`GET /policy` now exists in Bridle Backend 0.2.0, so the dashboard shows
the real daily cap, per-call max, allowlist, agents and emergency-stop
state. Against a 0.1 backend, `GET /policy` is a 404 and the dashboard
still says **"Can't confirm current policy details"** instead of
guessing; if 0.2 can't read the chain it answers 502 and the dashboard
says that, also without guessing. Gaps that remain:

- **No preview of a policy change's effect.** `POST /policy/preview` needs
  Bridle Contract v0.2 and isn't in Backend 0.2.0, so the payment
  simulator (upgrade plan item B1) is not built.
- **No per-agent totals or agent filter.** `GET /transactions` filters by
  status, destination and dates only. "Spent today, by agent" adds up one
  200-row page in the browser and says when its totals may be low; the
  Transactions screen can't filter by agent.
- **No x402 filter or resource URL.** x402 payments are recognised from
  their `detail` text and labelled "authorized, settled by the API". The
  API URL that was paid is logged by the backend, not stored, so the
  dashboard shows only the merchant address (the destination).
- **Transaction amounts are JSON numbers.** Exact up to 2^53 smallest units
  (about 900 million XLM). Policy amounts are parsed exactly at any size.

## Units and amounts

Every amount from Bridle Backend is an integer in the token's smallest
unit (e.g. stroops for native XLM), never a display decimal. All
conversion goes through `src/lib/decimal.ts` (backed by `decimal.js`) —
nowhere else in the app does `amount / 1e7` or similar. Every rendered
amount includes its token symbol (`src/components/common/MoneyAmount.tsx`)
— there's no code path that prints a bare number for money.

See the [data-fetching and caching guide](docs/data-fetching-and-caching.md)
for query-key conventions and cache refresh behavior after policy changes.

Only native XLM (7 decimals) is known out of the box. For any other
SEP-41 token, list its verified decimals in `VITE_TOKEN_DECIMALS` (see
`.env.example`). A token that isn't listed is never scaled by a guess:
its amounts are shown in raw on-chain units with an **"Unknown token,
decimals unverified"** badge, and the Policy page blocks editing limits
in it.

## Accessibility and trust signals

- **Status colours mean one thing everywhere**: healthy (green), warning
  (amber) and blocked (red). They are never decorative, and colour is
  never the only signal: pills carry text, and the spend bar has an
  accessible name and a spoken percentage.
- **Every pairing meets WCAG AA contrast in light and dark mode**
  (`src/index.css`). Text on a filled button or pill uses the `on-*`
  tokens instead of hardcoded white.
- **The confirm step before every signature is keyboard-safe**: focus
  starts on Cancel, Tab is trapped inside the dialog, Escape cancels, and
  focus returns to the button that opened it. The red "danger" tone is
  reserved for the emergency stop.
- **Visible focus ring** on every interactive element.
- **A crash never blanks the page**: an unexpected error in a page shows a
  message with "Try again" and a copyable error ID, and the navigation
  keeps working. Technical details go only to the browser console, logged
  with the same ID.
- **Checked in CI**: `e2e/demo-a11y.spec.ts` runs axe-core (WCAG 2.0, 2.1
  and 2.2 A/AA rules) on every screen, both confirm dialogs and the
  emergency-stop state, in both colour schemes, and fails on any serious
  or critical violation. `e2e/demo-keyboard.spec.ts` drives the confirm
  dialog with the keyboard only.

## Security headers

Production builds (including the live demo) carry a Content-Security-Policy
as a `<meta>` tag, injected at build time by `config/csp.ts`. GitHub Pages
can't set response headers, so a `<meta>` tag is the only option there.

- Everything is `'self'`-only. **No `'unsafe-inline'` or `'unsafe-eval'`**
  is used anywhere. Inline `style` props from React and Recharts are set
  through the CSSOM, which `style-src` doesn't restrict.
- `connect-src` is `'self'` for the demo, which never makes network calls.
  Real builds add only the origins of `VITE_BRIDLE_API_URL` and
  `VITE_SOROBAN_RPC_URL`.
- `vite dev` gets no CSP, because its HMR client needs inline scripts.
- The Playwright `demo` project runs against the production demo build and
  fails on any CSP violation (`e2e/demo-csp.spec.ts`).

What a `<meta>` CSP can't do: browsers ignore `frame-ancestors`,
`report-uri` and `sandbox` in it. If you host a real deployment yourself,
also send `Content-Security-Policy: frame-ancestors 'none'` (or
`X-Frame-Options: DENY`) as an HTTP header to prevent clickjacking.

Dependencies: CI runs `npm audit --audit-level=high` on every push and PR,
and Dependabot (`.github/dependabot.yml`) opens weekly update PRs for npm
packages and GitHub Actions.

## OpenAPI type generation

Backend API types in `src/api/generated.ts` are generated from the committed
OpenAPI schema snapshot in `openapi/bridle-backend.openapi.json` and
re-exported by `src/api/types.ts`.

```bash
npm run generate:api-types                                         # regenerate from openapi/bridle-backend.openapi.json
node scripts/generate-api-types.mjs --input http://localhost:8000/openapi.json  # regenerate from a live Bridle Backend
npm run check:api-types                                            # verify no drift (also enforced in CI)
```

When regenerating after a backend schema change, review all money fields
(`amount`, `total_spent`, `cap`, `remaining`, `approved_amount`, `daily_cap`,
`per_call_max`, `spent_today`, `remaining_today`) to ensure they remain
smallest-unit integers or decimal strings handled exclusively with `decimal.js`
via `src/lib/decimal.ts`.

## Testing

```bash
npm run lint      # oxlint
npm run typecheck # tsc
npm test          # component/unit tests (Vitest + Testing Library)
npm run test:coverage  # same, with the coverage floor CI enforces
npm run test:e2e  # Playwright: mocked backend + wallet, demo build, axe, keyboard
```

When the **Playwright e2e** job fails in CI, GitHub Actions uploads a `playwright-report` artifact (retained for 7 days) containing the HTML report (`playwright-report/`) and first-retry traces (`test-results/**/trace.zip`). Download and unzip it from the workflow run summary, then open the report (`npx playwright show-report playwright-report`) or replay a trace (`npx playwright show-trace test-results/<test>/trace.zip`). All e2e tests run against demo or mocked data and contain no secrets.

Coverage was 29.4% of lines on 2026-10-08 `main` and is 68.65% after the
v0.2.0 test work. CI fails below the floor in `vite.config.ts`, which only
ever goes up (see CONTRIBUTING.md).

- `src/lib/decimal.test.ts` — smallest-unit ↔ display conversion,
  precision, validation.
- `src/lib/rejectionReasons.test.ts` — every backend rejection code maps
  to a plain-language sentence, and an unmapped code falls back safely.
- `src/lib/stellarAddress.test.ts` — Stellar address validation.
- `src/components/policy/*.test.tsx` — the policy forms: invalid/negative
  amounts and malformed addresses are rejected before a signature is ever
  requested.
- `src/demo/mockBackend.test.ts` — the demo mock's responses, and that
  demo mode is off in normal builds.
- `e2e/demo.spec.ts` — the demo build shows the "Demo data" banner on
  every screen and never calls a backend.
- `e2e/overview.spec.ts` — connect wallet → view overview → view
  transaction history, against a mocked Bridle Backend (via Playwright's
  `page.route`) and a mocked Freighter (via a test-only seam in
  `src/lib/freighter.ts` — inert in real builds; a real extension can't
  run in a headless test browser).

## Project structure

```
src/
  api/          Typed request/response models + fetch clients (mirrors Bridle Backend's schemas)
  lib/          Decimal/unit math, Freighter wrapper, tx submission, address validation, rejection-reason copy
  context/      Wallet connection state
  hooks/        React Query hooks + policy-write mutations
  components/   Presentational components, grouped by screen (common/ is shared)
  pages/        Screen-level components wired to hooks
  demo/         Demo-mode flag and in-memory mock backend (demo builds only)
e2e/            Playwright tests
scripts/        Screenshot capture for the README
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, conventions, and the
money-handling rule, and [open issues](https://github.com/Bridle-Stellar/Bridle-Frontend/issues)
for work to pick up (look for `good first issue`). Security problems go
through [SECURITY.md](SECURITY.md), not public issues. Everyone taking part
follows the [Code of Conduct](CODE_OF_CONDUCT.md).

Browse the [documentation index](docs/README.md) for guides and screenshots.

## License

[MIT](LICENSE)
