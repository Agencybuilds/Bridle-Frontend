import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ConnectWallet } from './components/onboarding/ConnectWallet'
import { ErrorBoundary } from './components/common/ErrorBoundary'
import { LoadingState } from './components/common/LoadingState'
import { AppShell } from './components/layout/AppShell'
import { DemoBanner } from './components/layout/DemoBanner'
import { WalletProvider } from './context/WalletContext'
import { useWallet } from './context/walletState'
import { DEMO_MODE } from './demo/demoMode'
import { isRetryable } from './lib/userMessage'
import { OnboardingPage } from './pages/OnboardingPage'
import { OverviewPage } from './pages/OverviewPage'
import { PolicyPage } from './pages/PolicyPage'
import { SettingsPage } from './pages/SettingsPage'
import { TransactionsPage } from './pages/TransactionsPage'

// Vite's `base` (set for the GitHub Pages demo, which is served from a
// subpath); '/' everywhere else.
const ROUTER_BASENAME = import.meta.env.BASE_URL.replace(/\/+$/, '') || '/'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // One retry for transient failures (backend unreachable, 5xx). Never
      // for 4xx: retrying a 401 or 429 only repeats the problem.
      retry: (failureCount, error) => failureCount < 1 && isRetryable(error),
      // Pause background polling while the tab is hidden; resume when focused.
      refetchIntervalInBackground: false,
      refetchOnWindowFocus: true,
    },
  },
})

function AuthGate() {
  const { status, isViewer } = useWallet()

  if (status === 'checking') return <LoadingState label="Checking wallet…" />
  if (status !== 'connected' && !isViewer) return <ConnectWallet />

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<OverviewPage />} />
        <Route path="transactions" element={<TransactionsPage />} />
        <Route path="policy" element={<PolicyPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="onboarding" element={isViewer ? <Navigate to="/" replace /> : <OnboardingPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export function App() {
  return (
    <>
      {/* Outside the boundary: demo data stays labelled even after a crash. */}
      {DEMO_MODE && <DemoBanner />}
      {/* Retry drops cached responses, or the data that crashed the app would crash it again. */}
      <ErrorBoundary scope="app" onRetry={() => queryClient.clear()}>
        <QueryClientProvider client={queryClient}>
          <WalletProvider>
            <BrowserRouter basename={ROUTER_BASENAME}>
              <AuthGate />
            </BrowserRouter>
          </WalletProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </>
  )
}
