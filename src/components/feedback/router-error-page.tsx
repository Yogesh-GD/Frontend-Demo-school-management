import { useRouteError } from 'react-router-dom'
import { AppErrorBoundary } from '@/components/feedback/app-error-boundary'

export function RouterErrorPage() {
  const error = useRouteError()
  return <AppErrorBoundary error={error} resetErrorBoundary={() => window.location.reload()} />
}
