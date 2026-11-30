import { ArrowLeft, Compass } from 'lucide-react'
import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <main className="not-found-page">
      <Link to="/app" className="brand-lockup">
        <span className="brand-mark">
          <Compass size={19} />
        </span>
        <span className="brand-copy">
          <strong>schoolhouse</strong>
          <small>LEARNING, IN SYNC</small>
        </span>
      </Link>
      <span className="not-found-code">404</span>
      <h1>This page wandered off.</h1>
      <p>
        We couldn’t find the page you were looking for. Let’s get you back to your school workspace.
      </p>
      <Link to="/app" className="primary-button">
        <ArrowLeft size={16} /> Back to overview
      </Link>
    </main>
  )
}
