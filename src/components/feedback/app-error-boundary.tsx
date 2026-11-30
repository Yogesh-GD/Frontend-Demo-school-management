import { Component, type ErrorInfo, type ReactNode } from 'react'
import { CircleAlert, RotateCcw } from 'lucide-react'

type Props = { children?: ReactNode; error?: unknown; resetErrorBoundary?: () => void }
type State = { hasError: boolean }

export class AppErrorBoundary extends Component<Props, State> {
  override state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application render error', error, info.componentStack)
  }

  override render() {
    if (!this.state.hasError && !this.props.error) return this.props.children
    const reset = this.props.resetErrorBoundary ?? (() => this.setState({ hasError: false }))
    return (
      <main className="error-page">
        <span className="error-icon">
          <CircleAlert size={22} />
        </span>
        <span className="eyebrow">A SMALL INTERRUPTION</span>
        <h1>We hit a snag.</h1>
        <p>This page couldn’t load as expected. Try again, or return to your school workspace.</p>
        <button className="primary-button" onClick={reset}>
          <RotateCcw size={15} /> Try again
        </button>
      </main>
    )
  }
}
