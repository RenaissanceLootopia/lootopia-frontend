import RefreshCw from 'lucide-react/icons/refresh-cw'
import { getErrorMessage } from '../../api/errors'
import { Button, Message } from '../ui'

interface ErrorMessageProps {
  error: unknown
  context?: 'login'
  onRetry?: () => void
}

/** Erreur d'API traduite pour l'utilisateur, avec un bouton Réessayer facultatif. */
export function ErrorMessage({ error, context, onRetry }: ErrorMessageProps) {
  return (
    <Message
      tone="error"
      title={getErrorMessage(error, { context })}
      actions={
        onRetry && (
          <Button variant="secondary" compact icon={RefreshCw} onClick={onRetry}>
            Réessayer
          </Button>
        )
      }
    />
  )
}
