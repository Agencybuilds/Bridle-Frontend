# Dashboard security model

This document describes what the Bridle dashboard stores, what its
Content-Security-Policy (CSP) does, and what remains trusted. It is an
overview of the frontend's protections and limits, not a guarantee that
the app or its dependencies are free of vulnerabilities.

## What the dashboard stores

The dashboard does not store wallet private keys, seed phrases, or recovery
phrases. Freighter holds the owner's keys and performs signing. The
dashboard receives the public wallet address and network, and sends a
transaction to Freighter for approval.

While the page is open, the app keeps the connected address, policy and
transaction data in memory. The app does not persist those values or the
wallet address to browser storage. It does use `localStorage` for
non-secret alert preferences and state:

- the spend-alert threshold (80% by default, or off);
- whether a spend alert was dismissed for a policy day and threshold; and
- the last observed emergency-stop state, keyed by the public wallet
  address.

These values are not credentials. The app does not use cookies or
`sessionStorage` for authentication.

### API keys are visible to dashboard users

If `VITE_BRIDLE_API_KEY` is configured, Vite includes its value in the
browser JavaScript bundle and the dashboard sends it to Bridle Backend as
`X-API-Key`. Anyone who can load that build can extract the key. It is not
a secret once included in a frontend build. Use a dashboard-specific,
revocable key with limited access, and keep builds containing a key on a
private URL. Do not put privileged backend credentials in frontend
configuration.

## Content-Security-Policy

Production builds add a CSP meta tag at build time through
`config/csp.ts`. `vite dev` does not use this policy because the Vite
development server needs its hot-reload scripts.

The production policy limits scripts, styles, fonts, the base URL and
default resources to the same origin; allows images from the same origin
or `data:`; blocks plugins with `object-src 'none'`; and blocks form
submissions with `form-action 'none'`. It does not include
`'unsafe-inline'` or `'unsafe-eval'`.

For a demo build, `connect-src` is `'self'`; the demo uses mock data and
does not make backend or RPC requests. A normal production build adds only
the origins configured by `VITE_BRIDLE_API_URL` and
`VITE_SOROBAN_RPC_URL` to `'self'`. These are origins (scheme, host and
port), not individual URL paths.

React and Recharts may set inline style properties through the CSSOM.
That is different from allowing inline `<style>` blocks or `style`
attributes in HTML, which this policy does not enable.

### What the CSP test verifies

`e2e/demo-csp.spec.ts` runs against the production demo build. It checks
that there is exactly one CSP meta tag, then visits the connect screen,
overview, transactions, policy screen and emergency-stop confirmation,
and settings. It listens for `securitypolicyviolation` events and expects
none during that flow.

This test checks that the tested demo flow works under its CSP without a
reported policy violation. It does not prove that the app has no security
bugs, test every production configuration or third-party browser
extension, or verify HTTP response headers.

### Limits of a meta-tag policy

Browsers ignore `frame-ancestors`, `report-uri` and `sandbox` when they
appear in a meta CSP. For self-hosted deployments, configure an HTTP
`Content-Security-Policy` response header as well; in particular, use
`frame-ancestors 'none'` to prevent framing. GitHub Pages cannot configure
response headers, which is why the demo uses a meta tag.

The development server has no production CSP. Do not use `vite dev` as a
security-equivalent substitute for testing a production build.

## Trust and the malicious-backend threat

The dashboard reads policy and transaction data from Bridle Backend. It
also asks that backend to build unsigned policy transactions. A malicious
or compromised backend could return misleading data or an unexpected
transaction envelope.

The frontend checks the wallet's current account and network before
signing, and checks that the transaction envelope targets the configured
network. The owner must approve the signing request in Freighter. These
checks help prevent signing with the wrong account or for the wrong
network; they do **not** independently prove that a backend-built
transaction contains exactly the change shown in the dashboard.

Use only a Bridle Backend endpoint you trust. Review the old-to-new change
and network shown by the dashboard, and reject any Freighter request you
did not initiate or cannot explain. If backend data or a signing request
looks unexpected, cancel it and contact the backend operator. The
on-chain contract still enforces its own authorization and policy rules,
but an owner signature can authorize a transaction the owner did not
intend.

The CSP is defense in depth, not a way to make a backend trustworthy. It
does not stop a malicious backend from returning false policy data or an
unexpected unsigned transaction, and it does not protect against a
compromised frontend origin, dependency, browser, or wallet extension.
