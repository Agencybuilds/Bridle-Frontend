# Glossary

Plain-language explanations of terms used in the Bridle dashboard.

- **Agent** — Software that can make payments using the wallet, within the
  spending rules set by the owner.
- **Allowlist** — The list of destination addresses the agent is permitted to
  pay. The dashboard also calls this the destination allowlist.
- **Daily cap** — The maximum total the agent or agents may spend in a day.
  Agents under the same policy share this cap.
- **Destination** — The address or merchant receiving a payment.
- **Emergency stop** — A control that halts all spending until the owner
  resumes it. It is sometimes called a kill switch.
- **Freighter** — The browser wallet extension used to connect an owner's
  wallet and sign policy changes.
- **Mainnet** — The live Stellar network, where transactions can involve real
  assets.
- **Owner** — The wallet that controls the spending policy and must sign
  policy changes.
- **Per-call max** — The largest amount the agent may spend in a single
  payment.
- **Policy** — The spending rules for the agent, including its daily cap,
  per-call max, allowlist, and emergency-stop state.
- **Rejection reason** — The plain-language explanation of why a payment was
  blocked by a spending rule or another check.
- **Smallest unit** — The integer unit used to represent a token amount on the
  network. For XLM, the smallest unit is a stroop.
- **Stroop** — The smallest unit of XLM. One XLM is ten million stroops.
- **Testnet** — A Stellar network used for testing rather than everyday live
  transactions.
- **Token decimals** — The number of decimal places a token uses to show
  amounts. Bridle needs verified decimals to safely convert between displayed
  amounts and network units.
- **Transaction** — A payment and its recorded result, such as approved or
  blocked.
- **Unknown token, decimals unverified** — A warning shown when Bridle cannot
  safely convert a token amount because its decimal places have not been
  verified. The amount is shown in raw units and its policy limits cannot be
  edited.
- **Wallet** — The account used to connect to the dashboard and authorize
  policy changes.
- **x402** — A payment to an API that requested payment over HTTP. Bridle
  checks and records the spending authorization; the API's facilitator
  settles the transfer.
- **XLM** — Stellar's native token, used to pay network fees and make
  payments.
