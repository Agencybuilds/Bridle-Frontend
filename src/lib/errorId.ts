/**
 * Short random reference for one crash, e.g. `BR-3F9A-07C2`. It carries no
 * information about the error, the wallet or the owner: it only ties what
 * the owner quotes to the matching browser console entry.
 *
 * Uses getRandomValues rather than randomUUID, which doesn't exist on
 * plain-http origins other than localhost.
 */
export function createErrorId(): string {
  const hex = Array.from(crypto.getRandomValues(new Uint8Array(4)), (byte) => byte.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()
  return `BR-${hex.slice(0, 4)}-${hex.slice(4)}`
}
