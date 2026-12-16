import { useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { Link, useLocation } from 'react-router'
import { ApiError, isNetworkError, MESSAGES } from '../../api/errors'
import type { Credentials } from '../../auth/AuthContext'
import { INVALID_EMAIL, isValidEmail } from '../../auth/email'
import { useAuth } from '../../auth/useAuth'
import { ErrorMessage } from '../../components/ErrorMessage/ErrorMessage'
import {
  AuthLayout,
  Button,
  Message,
  PasswordField,
  TextField,
  focusFirstInvalid,
} from '../../components/ui'

/** Transmis par l'inscription : message de succès et e-mail du compte créé. */
interface LoginLocationState {
  flash?: string
  email?: string
}

type FieldErrors = Partial<Record<keyof Credentials, string>>

function validate(values: Credentials): FieldErrors {
  const next: FieldErrors = {}
  if (!isValidEmail(values.email)) next.email = INVALID_EMAIL
  if (!values.password) next.password = 'Saisissez votre mot de passe'
  return next
}

export function LoginPage() {
  const { login, sessionExpired } = useAuth()
  const location = useLocation()
  const { flash, email: createdEmail } = (location.state as LoginLocationState | null) ?? {}
  const formRef = useRef<HTMLFormElement>(null)
  const [values, setValues] = useState<Credentials>({ email: createdEmail ?? '', password: '' })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [loginError, setLoginError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)

  function update(key: keyof Credentials, value: string) {
    setValues((previous) => ({ ...previous, [key]: value }))
    // Une erreur affichée suit la saisie et disparaît dès que la valeur convient.
    setErrors((previous) =>
      previous[key] ? { ...previous, [key]: validate({ ...values, [key]: value })[key] } : previous,
    )
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const localErrors = validate(values)
    if (Object.keys(localErrors).length > 0) {
      flushSync(() => {
        setErrors(localErrors)
        setLoginError(null)
      })
      focusFirstInvalid(formRef.current)
      return
    }

    setErrors({})
    setLoginError(null)
    setBusy(true)
    try {
      // La garde GuestOnly renvoie ensuite vers l'accueil du rôle.
      await login(values)
    } catch (error) {
      const offline = isNetworkError(error)
      flushSync(() => {
        setLoginError(error)
        // Sans réponse de l'API, le mot de passe reste en place pour que « Réessayer » le renvoie.
        if (!offline) setValues((previous) => ({ ...previous, password: '' }))
        setBusy(false)
      })
      if (!offline) formRef.current?.querySelector<HTMLInputElement>('[name="password"]')?.focus()
    }
  }

  return (
    <AuthLayout>
      <div className="auth-layout__heading stack stack--tight">
        <h1>Connexion</h1>
        <p className="text-muted">Retrouvez vos chasses et votre progression.</p>
      </div>
      {loginError ? (
        <ErrorMessage
          error={loginError}
          context="login"
          onRetry={isNetworkError(loginError) ? () => formRef.current?.requestSubmit() : undefined}
        >
          {loginError instanceof ApiError && loginError.status === 401
            ? 'Vérifiez votre saisie puis réessayez.'
            : null}
        </ErrorMessage>
      ) : flash ? (
        <Message tone="success" title={flash} />
      ) : sessionExpired ? (
        <Message tone="info" title={MESSAGES.sessionExpired} />
      ) : null}
      <form ref={formRef} className="stack stack--loose" noValidate onSubmit={handleSubmit}>
        <TextField
          label="Adresse e-mail"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={values.email}
          onChange={(event) => update('email', event.target.value)}
          error={errors.email}
        />
        <PasswordField
          label="Mot de passe"
          name="password"
          autoComplete="current-password"
          autoFocus={!!createdEmail}
          required
          value={values.password}
          onChange={(event) => update('password', event.target.value)}
          error={errors.password}
        />
        <Button type="submit" fullWidth busy={busy}>
          Se connecter
        </Button>
      </form>
      <p className="auth-layout__link">
        Pas encore de compte&nbsp;? <Link to="/inscription">Créer un compte</Link>
      </p>
      <p className="auth-layout__link text-sm">
        <Link to="/confidentialite">Confidentialité</Link>
      </p>
    </AuthLayout>
  )
}
