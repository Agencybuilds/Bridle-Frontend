import { Component, type ErrorInfo, type ReactNode } from 'react'
import { createErrorId } from '../../lib/errorId'
import { CrashFallback } from './CrashFallback'

interface Props {
  /** `app` replaces the whole screen; `page` replaces only the page inside the shell. */
  scope: 'app' | 'page'
  /** Runs just before the children are rendered again, to clear whatever state crashed them. */
  onRetry?: () => void
  children: ReactNode
}

interface State {
  errorId: string | null
}

/**
 * Catches errors thrown while rendering, so a bug shows a way to recover
 * instead of a blank page. The error itself only goes to the browser
 * console, next to the ID the owner sees; it is never rendered.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { errorId: null }

  static getDerivedStateFromError(): State {
    return { errorId: createErrorId() }
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error(`[Bridle] Error ID ${this.state.errorId}`, error, info.componentStack)
  }

  handleRetry = () => {
    this.props.onRetry?.()
    this.setState({ errorId: null })
  }

  render() {
    const { errorId } = this.state
    if (errorId === null) return this.props.children
    return <CrashFallback scope={this.props.scope} errorId={errorId} onRetry={this.handleRetry} />
  }
}
