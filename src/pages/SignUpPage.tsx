import { useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { Link, useNavigate } from 'react-router'
import { apiRequest } from '../api/httpClient'
import { ApiError, getErrorMessage, getFieldErrors } from '../api/errors'
import {
  AuthLayout,
  Button,
  Checkbox,
  ChoiceCards,
  Message,
  PasswordField,
  TextField,
  focusFirstInvalid,
} from '../components/ui'
import './SignUpPage.css'

type Role = 'JOUEUR' | 'ORGANISATEUR'

interface FormValues {
  email: string
  pseudo: string
  password: string
  role: Role | ''
  terms: boolean
  age: boolean
}

type FieldErrors = Partial<Record<keyof FormValues, string>>

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const PSEUDO_PATTERN = /^[A-Za-z0-9_-]{3,20}$/

// RG-02 : contrôles côté client pour éviter un aller-retour inutile, l'API reste l'arbitre final.
function validate(values: FormValues): FieldErrors {
  const next: FieldErrors = {}
  if (!EMAIL_PATTERN.test(values.email)) {
    next.email = 'Saisissez une adresse e-mail valide, par exemple nom@exemple.fr'
  }
  if (!PSEUDO_PATTERN.test(values.pseudo)) {
    next.pseudo = 'Le pseudo doit contenir 3 à 20 caractères : lettres, chiffres, _ ou -.'
  }
  if (values.password.length < 12 || values.password.length > 64) {
    next.password = 'Le mot de passe doit contenir 12 à 64 caractères.'
  }
  if (!values.role) {
    next.role = 'Choisissez votre rôle.'
  }
  if (!values.terms) {
    next.terms = "Cochez les conditions d'utilisation pour continuer."
  }
  if (!values.age) {
    next.age = 'Confirmez avoir 15 ans ou plus pour continuer.'
  }
  return next
}

/**
 * Lit les erreurs par champ d'une réponse d'API (400 ou 409 avec un tableau errors).
 * Les clés inconnues sont ignorées : l'erreur reste affichée dans le message global.
 */
function mapApiFieldErrors(error: unknown): FieldErrors {
  const mapped: FieldErrors = {}
  const fields = getFieldErrors(error)
  for (const key of Object.keys(fields) as (keyof FormValues)[]) {
    if (key === 'email' || key === 'pseudo' || key === 'password') {
      mapped[key] = fields[key]
    }
  }
  return mapped
}

export function SignUpPage() {
  const navigate = useNavigate()
  const formRef = useRef<HTMLFormElement>(null)
  const [values, setValues] = useState<FormValues>({
    email: '',
    pseudo: '',
    password: '',
    role: '',
    terms: false,
    age: false,
  })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [globalError, setGlobalError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((previous) => ({ ...previous, [key]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const localErrors = validate(values)
    if (Object.keys(localErrors).length > 0) {
      flushSync(() => {
        setErrors(localErrors)
        setGlobalError(null)
      })
      focusFirstInvalid(formRef.current)
      return
    }

    setErrors({})
    setGlobalError(null)
    setBusy(true)
    try {
      await apiRequest('/auth/register', {
        method: 'POST',
        body: {
          email: values.email,
          pseudo: values.pseudo,
          password: values.password,
          role: values.role,
        },
      })
      navigate('/connexion', {
        replace: true,
        state: { flash: 'Compte créé, vous pouvez vous connecter.' },
      })
    } catch (error) {
      const fieldErrors = mapApiFieldErrors(error)
      const hasFieldErrors = Object.keys(fieldErrors).length > 0
      flushSync(() => {
        setErrors(fieldErrors)
        setGlobalError(hasFieldErrors ? null : getRegisterErrorMessage(error))
        setBusy(false)
      })
      if (hasFieldErrors) focusFirstInvalid(formRef.current)
    }
  }

  return (
    <AuthLayout>
      <div className="stack stack--tight">
        <h1 className="sign-up__title">Créer un compte</h1>
        <p className="text-muted">Choisissez votre rôle, inscrivez-vous en moins d'une minute.</p>
      </div>
      {globalError && <Message tone="error" title={globalError} />}
      <form ref={formRef} className="stack stack--loose" noValidate onSubmit={handleSubmit}>
        <TextField
          label="Adresse e-mail"
          name="email"
          type="email"
          autoComplete="email"
          requirement="required"
          value={values.email}
          onChange={(event) => update('email', event.target.value)}
          error={errors.email}
        />
        <TextField
          label="Pseudo"
          name="pseudo"
          autoComplete="username"
          requirement="required"
          help="3 à 20 caractères : lettres, chiffres, _ ou -."
          value={values.pseudo}
          onChange={(event) => update('pseudo', event.target.value)}
          error={errors.pseudo}
        />
        <PasswordField
          label="Mot de passe"
          name="password"
          autoComplete="new-password"
          requirement="required"
          help="12 caractères minimum."
          value={values.password}
          onChange={(event) => update('password', event.target.value)}
          error={errors.password}
        />
        <ChoiceCards<Role>
          legend="Je souhaite"
          name="role"
          required
          help="Le rôle ne pourra plus être modifié ensuite."
          value={values.role || undefined}
          onChange={(value) => update('role', value)}
          error={errors.role}
          options={[
            { value: 'JOUEUR', title: 'Participer à des chasses', help: 'Rôle Joueur' },
            {
              value: 'ORGANISATEUR',
              title: 'Créer et publier des chasses',
              help: 'Rôle Organisateur',
            },
          ]}
        />
        <Checkbox
          label="J'accepte les conditions d'utilisation"
          name="terms"
          checked={values.terms}
          onChange={(event) => update('terms', event.target.checked)}
          error={errors.terms}
        />
        <Checkbox
          label="J'ai 15 ans ou plus"
          name="age"
          checked={values.age}
          onChange={(event) => update('age', event.target.checked)}
          error={errors.age}
        />
        <Button type="submit" fullWidth busy={busy}>
          Créer mon compte
        </Button>
      </form>
      <p className="sign-up__links">
        <Link to="/connexion">J'ai déjà un compte</Link>
        <Link to="/confidentialite">Confidentialité</Link>
      </p>
    </AuthLayout>
  )
}

/**
 * Message global d'inscription : un 409 sans tableau errors affiche son detail en français ;
 * les autres cas passent par la traduction commune DOC-02 §8.
 */
function getRegisterErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) {
    const detail = error.problem?.detail?.trim()
    if (detail) return detail
  }
  return getErrorMessage(error)
}
