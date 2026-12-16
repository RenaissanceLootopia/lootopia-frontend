import RefreshCw from 'lucide-react/icons/refresh-cw'
import type { ReactNode } from 'react'
import { getErrorMessage } from '../../api/errors'
import { Button, Message } from '../ui'

interface ErrorMessageProps {
  error: unknown
  context?: 'login'
  onRetry?: () => void
  /** Texte sous le message, facultatif. */
  children?: ReactNode
}

/** Erreur d'API traduite pour l'utilisateur, avec un bouton Réessayer facultatif. */
export function ErrorMessage({ error, context, onRetry, children }: ErrorMessageProps) {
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
    >
      {children}
    </Message>
  )
}
