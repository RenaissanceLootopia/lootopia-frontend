import { getErrorMessage } from '../api/errors'

interface ErrorMessageProps {
  error: unknown
  context?: 'login'
  onRetry?: () => void
}

export function ErrorMessage({ error, context, onRetry }: ErrorMessageProps) {
  return (
    <div className="error-message" role="alert">
      <p>{getErrorMessage(error, { context })}</p>
      {onRetry && (
        <button type="button" onClick={onRetry}>
          Réessayer
        </button>
      )}
    </div>
  )
}
