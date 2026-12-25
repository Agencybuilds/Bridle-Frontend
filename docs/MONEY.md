# Money handling

Amounts in Bridle are integer counts of a token's smallest unit. For native
XLM, one XLM is 10,000,000 stroops (7 decimal places). An API amount such as
`1250000000` therefore means `125` XLM, not `1,250,000,000` XLM.

Use [`src/lib/decimal.ts`](../src/lib/decimal.ts) for conversions and amount
comparisons. It uses `decimal.js` so money values are not calculated with
binary floating-point arithmetic. Render amounts through
`MoneyAmount`/`formatMoney` so the token and its units are visible.

## Converting XLM

Pass decimal strings to conversion and comparison helpers. `toDisplayAmount`
converts smallest units to a human-readable decimal string; `toSmallestUnit`
converts a typed decimal string back to an integer string for a request:

```ts
import {
  formatMoney,
  toDisplayAmount,
  toSmallestUnit,
} from './src/lib/decimal'

toDisplayAmount('1250000000', 'native') // '125'
toSmallestUnit('12.5', 'native') // '125000000'
formatMoney('1250000000', 'native') // '125 XLM'
```

These XLM examples are exercised by `src/lib/decimal.test.ts`. Run them with
`npm test -- src/lib/decimal.test.ts`.

Use `Decimal` for other decimal arithmetic, and construct it from strings:

```ts
import Decimal from 'decimal.js'

new Decimal('0.1').plus('0.2').toString() // '0.3'
```

Do not convert money to `Number` for arithmetic or display:

```ts
// Incorrect: binary floating-point arithmetic produces 0.30000000000000004.
0.1 + 0.2

// Incorrect: a large integer may already be rounded before conversion.
Number('9007199254740993')

// Incorrect: amounts can acquire floating-point error or lose precision.
const xlm = Number(smallestUnit) / 1e7
```

Avoid `parseFloat`, `Number(...)` arithmetic, and inline scale factors such as
`1e7` for money. `spentFraction` intentionally returns a `number` for a
clamped 0–1 visualization ratio; it is not an amount and must not be used to
produce a transaction value.

## Precision and rounding

- `toSmallestUnit` requires the typed value to fit the token's configured
  decimal precision. It does not round: for native XLM,
  `toSmallestUnit('0.12345678', 'native')` throws because XLM supports at most
  7 fractional digits.
- `toDisplayAmount` formats to the token's configured number of decimal
  places with `Decimal.toFixed` (decimal.js defaults to `ROUND_HALF_UP`) and
  trims trailing zeroes. A valid smallest-unit amount is an integer, so
  converting one to display form does not need to discard fractional smallest
  units.
- Never guess a token's scale. Native XLM uses 7 places; other token scales
  must be verified and configured. If decimals are unknown, display stays in
  raw integer units and converting a typed amount to smallest units throws.

## JSON number limits

JavaScript `Number` represents integers exactly only through
`Number.MAX_SAFE_INTEGER` (`9007199254740991`). JSON numeric tokens are parsed
as `Number` by `JSON.parse`; an integer larger than that limit may be rounded
before `decimal.js` ever receives it. Converting that rounded value to a
`Decimal` cannot recover the missing digits.

For example:

```ts
JSON.parse('{"amount":9007199254740993}').amount
// 9007199254740992: the original final digit has been lost

new Decimal('9007199254740993').toString()
// '9007199254740993': exact because the original digits were passed as a string
```

For amounts that may exceed the safe-integer limit, preserve the raw integer
digits before `JSON.parse` turns them into a `Number`, or have the API encode
them as quoted decimal strings. The `GET /policy` amount parser in
`src/api/policy.ts` preserves its four integer amount fields as strings before
parsing; do not assume ordinary JSON parsing does this for other fields or
endpoints. Other amount fields currently typed as `number` in
`src/api/types.ts` must stay within the safe-integer limit unless their
response parsing and types are changed to preserve decimal strings.
