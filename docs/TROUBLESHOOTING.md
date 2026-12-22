# Troubleshooting

Common wallet, network, and backend connection problems in the Bridle
dashboard. Quoted dashboard messages are the text shown by the app. Browser
CORS messages vary slightly by browser and by the URLs involved.

## Wallet and Freighter

### Freighter isn't installed

**Symptom:** The Connect screen says **"Freighter isn't installed"**, or
shows: **"Freighter isn't installed in this browser. Install the Freighter
extension, then reload this page."**

**Cause:** Freighter is missing, disabled, or unavailable in the browser
profile where Bridle is open.

**Fix:** Install or enable the [Freighter browser extension](https://www.freighter.app/)
in that browser profile, then reload Bridle. Demo mode uses a sample wallet
and does not connect to Freighter.

### The Freighter request was declined

**Symptom:** **"You declined the request in Freighter. Nothing was
changed."**

**Cause:** The request was declined, the Freighter prompt was closed, or the
prompt timed out.

**Fix:** Retry the action and approve the request in Freighter. No policy
change was signed by the failed request.

### Freighter is locked or disconnected from the site

**Symptom:** **"Freighter is locked or no longer connected to this site.
Open the Freighter extension, unlock it, then try again. Nothing was
changed."** The dashboard may also show **"Freighter is locked"**.

**Cause:** The wallet is locked or this site no longer has permission to
read the connected account.

**Fix:** Unlock Freighter. If Bridle is no longer authorized, restore this
site's access in Freighter, then reconnect. Retry the action; nothing was
signed.

### Freighter switched to another account

**Symptom:** **"Freighter switched to a different account (...) from the one
you connected (...). Nothing was signed."** A notice may also say
**"Freighter switched to a different account (...). This dashboard now uses
that account."**

**Cause:** The active Freighter account changed after connecting Bridle.

**Fix:** Switch Freighter back to the original account, or disconnect and
reconnect to use the new one. Policy changes still require the policy
owner's wallet to sign.

## Network

### Freighter and the dashboard are on different networks

**Symptom:** The network chip says, for example,
**"Wrong network: Freighter is on MAINNET, expected TESTNET"**. A signing
attempt may say: **"Freighter is set to MAINNET, but this dashboard is set
up for TESTNET. Nothing was signed. Switch Freighter to TESTNET, then try
again."**

**Cause:** Freighter's selected Stellar network differs from the network
configured for this dashboard. Bridle blocks signing rather than risk
changing policy on the wrong network.

**Fix:** Set Freighter to the network named after **expected** in the chip,
then retry. The chip also appears before connecting a wallet and shows the
dashboard's configured network.

### The dashboard and Bridle Backend target different networks

**Symptom:** A policy change is refused for a network mismatch even though
Freighter appears to be on the network shown by the dashboard.

**Cause:** The frontend and backend must build and submit policy changes
for the same Stellar network. A mismatch can occur between
`VITE_STELLAR_NETWORK_PASSPHRASE` and the backend's `NETWORK_PASSPHRASE`,
or between `VITE_SOROBAN_RPC_URL` and the backend's `SOROBAN_RPC_URL`.

**Fix:** Ask the backend operator to confirm those network settings match.
Update the frontend `.env` values to match, then restart the dev server or
rebuild and redeploy the dashboard. If the error names a network different
from the chip, check the backend settings as well as Freighter.

## Backend connection and CORS

### The dashboard cannot reach Bridle Backend

**Symptom:** **"Can't reach Bridle Backend. Check that it's running and
that this dashboard points at it (VITE_BRIDLE_API_URL), then try again."**

**Cause:** The backend is stopped or unreachable, or
`VITE_BRIDLE_API_URL` points to the wrong host or port.

**Fix:** Make sure Bridle Backend is running and set
`VITE_BRIDLE_API_URL` to its base URL (for local development, the default
is `http://localhost:8000`). Restart the dev server after changing `.env`.
If the backend is reachable but the browser reports a CORS error, use the
next section.

### The browser blocks the backend request because of CORS

**Symptom:** The browser console may show a message like:

> Access to fetch at 'http://localhost:8000/policy' from origin
> 'http://localhost:5173' has been blocked by CORS policy: No
> 'Access-Control-Allow-Origin' header is present on the requested resource.

The dashboard may also show **"Can't reach Bridle Backend"** because the
browser does not let the app read the blocked response.

**Cause:** The backend has not allowed the dashboard's origin. Different
ports count as different origins, so the local dashboard at
`http://localhost:5173` and backend at `http://localhost:8000` need explicit
cross-origin permission. Requests with JSON or an API key may also require
the backend to answer the browser's preflight `OPTIONS` request.

**Fix:** Ask the backend operator to allow the exact dashboard origin and
the required request methods and headers (including `Content-Type` and,
when configured, `X-API-Key`). Restart the backend after changing its CORS
settings. CORS must be enabled by the backend; setting a request header in
the frontend cannot grant permission.
