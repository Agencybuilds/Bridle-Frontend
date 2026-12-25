# Adding a component and testing it

Use the existing folder boundaries and test tools so new UI stays easy to
find and verify.

## Choose a location and name

- Put a component used by multiple screens in `src/components/common/`.
- Put a screen-specific component in that screen's folder, such as
  `src/components/policy/` or `src/components/overview/`.
- Keep components presentational: render props and handle user events.
  Pages and hooks own data fetching; use existing context or hooks only
  when the component genuinely needs them.
- Use a PascalCase filename and a named export, for example
  `ExampleCard.tsx`. Put its test beside it as `ExampleCard.test.tsx`.
- Prefer semantic HTML, accessible names, and the project's existing
  components and styling conventions.

## Component template

Save this as `src/components/common/ExampleCard.tsx`:

```tsx
import { Card } from './Card'

interface ExampleCardProps {
  title: string
  description: string
}

export function ExampleCard({ title, description }: ExampleCardProps) {
  return (
    <Card title={title}>
      <p className="text-sm text-ink-muted">{description}</p>
    </Card>
  )
}
```

The component accepts the data it needs through typed props, delegates its
shared card layout to `Card`, and does not fetch data itself.

## Test template

Save this beside the component as
`src/components/common/ExampleCard.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ExampleCard } from './ExampleCard'

describe('ExampleCard', () => {
  it('shows its title and description', () => {
    render(<ExampleCard title="Daily cap" description="25 XLM per day" />)

    expect(screen.getByRole('heading', { name: 'Daily cap' })).toBeInTheDocument()
    expect(screen.getByText('25 XLM per day')).toBeInTheDocument()
  })
})
```

Test what a person can observe: find elements by role or visible text and
exercise interactive behavior with `userEvent` when needed. Avoid testing
internal state or implementation details. For a simple presentational
component, Testing Library's `render` is enough.

## When to use `renderWithProviders`

Use `renderWithProviders` from `src/test/renderWithProviders.tsx` when the
component or page needs the app's wallet context, router, or React Query
client. It wraps the component in a `QueryClientProvider`,
`WalletContext.Provider`, and `MemoryRouter`. Each render gets a fresh
query client with retries disabled and a connected test wallet by default;
the helper also returns the `queryClient` and wallet value for assertions.
It does not connect to Freighter or a real backend.

For example, a test of `WalletNotices` can supply a locked wallet:

```tsx
import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { connectedWallet, renderWithProviders } from '../../test/renderWithProviders'
import { WalletNotices } from './WalletNotices'

describe('WalletNotices', () => {
  it('explains when Freighter is locked', () => {
    renderWithProviders(<WalletNotices />, { wallet: connectedWallet({ locked: true }) })

    expect(screen.getByText('Freighter is locked')).toBeInTheDocument()
  })
})
```

The helper also accepts a `route` when a component depends on the current
URL. For components that fetch data, stub requests with `mockBackend` from
`src/test/mockFetch.ts`; never rely on a live backend in a unit test.

## Run the checks

```bash
npm run lint
npm run typecheck
npm run test:coverage
npm run build
```
