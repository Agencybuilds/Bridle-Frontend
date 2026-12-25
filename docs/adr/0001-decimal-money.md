# ADR 0001: Decimal arithmetic and string amounts

- Status: Accepted

## Context

Money from the backend is expressed in a token's smallest units. JavaScript
`Number` uses binary floating point and cannot represent every integer above
`2^53` exactly. Rounding during conversion or comparison could show the wrong
amount or produce an incorrect policy value.

## Decision

Use `decimal.js` through `src/lib/decimal.ts` for monetary parsing,
conversion, comparison, and formatting. Keep user-entered decimal amounts
and policy smallest-unit values as base-10 strings at input and API
boundaries; use integer smallest units as the canonical monetary unit.
Do not use native floating-point arithmetic for money.

## Trade-offs

`decimal.js` adds a dependency and requires explicit parsing and formatting.
`BigInt` would represent smallest-unit integers exactly, but fractional
input and display conversion would need custom scaling logic. `Number` is
simpler, but its precision and decimal representation are unsafe for money.
Decimal operations also have a configured precision, so callers must choose
appropriate precision and validate conversions.

Transaction responses currently contain JSON number amounts, exact only
through `2^53` smallest units. Converting such a value with `decimal.js`
cannot recover precision already lost during JSON parsing; string amounts
from the backend are needed to remove that limit.

## Related guidance

See the [money-handling rule](../../CONTRIBUTING.md#money-handling-rule).
