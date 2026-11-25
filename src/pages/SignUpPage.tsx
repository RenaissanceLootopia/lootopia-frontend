import { useId, useRef, useState, type FormEvent } from 'react'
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
  useAfterClick,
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

interface GlobalError {
  title: string
  text?: string
}

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const PSEUDO_PATTERN = /^[A-Za-z0-9_-]{3,20}$/

// RG-02 : contrôles côté client pour éviter un aller-retour inutile, l'API reste l'arbitre final.
function validate(values: FormValues): FieldErrors {
  const next: FieldErrors = {}
  if (!EMAIL_PATTERN.test(values.email)) {
    next.email = 'Saisissez une adresse e-mail valide, par exemple nom@exemple.fr'
  }
  if (!PSEUDO_PATTERN.test(values.pseudo)) {
    next.pseudo = '3 à 20 caractères : lettres, chiffres, _ ou -, sans espace'
  }
  const passwordLength = values.password.length
  if (passwordLength < 12 || passwordLength > 64) {
    const typed = passwordLength > 1 ? 'saisis' : 'saisi'
    next.password = `Entre 12 et 64 caractères (${passwordLength} ${typed})`
  }
  if (!values.role) {
    next.role = 'Choisissez votre rôle'
  }
  return next
}

// Textes de la maquette E-02 (P-01 L-01 et L-02).
const EMAIL_TAKEN = 'Un compte existe déjà avec cet e-mail'
const PSEUDO_TAKEN = 'Ce pseudo est déjà utilisé'

/**
 * Lit les erreurs par champ d'une réponse d'API. Un 400 les liste dans errors. Un 409 ne nomme les
 * champs pris que dans son detail (ADR-003) : on les y cherche, et un detail sans champ reconnu reste
 * affiché dans le message global.
 */
function mapApiFieldErrors(error: unknown): FieldErrors {
  const mapped: FieldErrors = {}
  const fields = getFieldErrors(error)
  for (const key of Object.keys(fields) as (keyof FormValues)[]) {
    if (key === 'email' || key === 'pseudo' || key === 'password') {
      mapped[key] = fields[key]
    }
  }
  if (error instanceof ApiError && error.status === 409) {
    const detail = error.problem?.detail ?? ''
    if (/e-mail/i.test(detail)) mapped.email ??= EMAIL_TAKEN
    if (/pseudo/i.test(detail)) mapped.pseudo ??= PSEUDO_TAKEN
  }
  return mapped
}

export function SignUpPage() {
  const navigate = useNavigate()
  const formRef = useRef<HTMLFormElement>(null)
  const submitReasonId = useId()
  const afterClick = useAfterClick()
  const [values, setValues] = useState<FormValues>({
    email: '',
    pseudo: '',
    password: '',
    role: '',
    terms: false,
    age: false,
  })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [globalError, setGlobalError] = useState<GlobalError | null>(null)
  const [busy, setBusy] = useState(false)
  const consentGiven = values.terms && values.age

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((previous) => ({ ...previous, [key]: value }))
    // Une erreur affichée suit la saisie et disparaît dès que la valeur convient. Celle de l'API
    // portait sur l'ancienne valeur, elle s'efface aussi.
    setErrors((previous) =>
      previous[key] ? { ...previous, [key]: validate({ ...values, [key]: value })[key] } : previous,
    )
  }

  // RG-01, RG-02 : contrôle en quittant un champ rempli, sans attendre l'envoi. Un champ resté
  // vide n'est signalé qu'à l'envoi.
  function handleBlur(key: 'email' | 'pseudo' | 'password') {
    if (!values[key]) return
    const error = validate(values)[key]
    if (error) afterClick(() => setErrors((previous) => ({ ...previous, [key]: error })))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || !consentGiven) return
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
          // RG-22, RG-27 : l'API refuse un compte sans ces deux accords.
          acceptTerms: values.terms,
          ageConfirmed: values.age,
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
        setGlobalError(hasFieldErrors ? null : getRegisterError(error))
        // P-01 L-08 : la saisie est conservée après une erreur réseau, sauf le mot de passe.
        if (isNetworkError(error)) setValues((previous) => ({ ...previous, password: '' }))
        setBusy(false)
      })
      if (hasFieldErrors) focusFirstInvalid(formRef.current)
    }
  }

  return (
    <AuthLayout>
      <div className="sign-up__heading stack stack--tight">
        <h1>Créer un compte</h1>
        <p className="text-muted">Tous les champs sont obligatoires.</p>
      </div>
      {globalError && (
        <Message tone="error" title={globalError.title}>
          {globalError.text}
        </Message>
      )}
      <form ref={formRef} className="stack stack--loose" noValidate onSubmit={handleSubmit}>
        <TextField
          label="Adresse e-mail"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={values.email}
          onChange={(event) => update('email', event.target.value)}
          onBlur={() => handleBlur('email')}
          error={errors.email}
        />
        <TextField
          label="Pseudo"
          name="pseudo"
          autoComplete="username"
          required
          help="3 à 20 caractères : lettres, chiffres, _ ou -. Il est visible par les organisateurs des chasses que vous rejoignez."
          value={values.pseudo}
          onChange={(event) => update('pseudo', event.target.value)}
          onBlur={() => handleBlur('pseudo')}
          error={errors.pseudo}
        />
        <PasswordField
          label="Mot de passe"
          name="password"
          autoComplete="new-password"
          required
          help="Entre 12 et 64 caractères."
          value={values.password}
          onChange={(event) => update('password', event.target.value)}
          onBlur={() => handleBlur('password')}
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
        <div className="stack stack--tight">
          <Checkbox
            label="J'accepte les conditions d'utilisation"
            name="terms"
            checked={values.terms}
            onChange={(event) => update('terms', event.target.checked)}
          />
          <Checkbox
            label="J'ai 15 ans ou plus"
            name="age"
            checked={values.age}
            onChange={(event) => update('age', event.target.checked)}
          />
        </div>
        <div className="stack stack--tight">
          <Button
            type="submit"
            fullWidth
            busy={busy}
            disabled={!consentGiven}
            aria-describedby={consentGiven ? undefined : submitReasonId}
          >
            Créer mon compte
          </Button>
          {!consentGiven && (
            <p className="text-sm text-muted" id={submitReasonId}>
              Cochez les deux cases pour créer votre compte.
            </p>
          )}
        </div>
        <p className="text-sm text-muted">
          Pour savoir quelles données sont collectées et pourquoi, consultez la page{' '}
          <Link to="/confidentialite">Confidentialité</Link>.
        </p>
      </form>
      <p className="sign-up__switch">
        Déjà un compte&nbsp;? <Link to="/connexion">Se connecter</Link>
      </p>
    </AuthLayout>
  )
}

function isNetworkError(error: unknown): boolean {
  return error instanceof ApiError && error.kind === 'network'
}

/**
 * Message global d'inscription : un 409 sans tableau errors affiche son detail en français ;
 * les autres cas passent par la traduction commune DOC-02 §8.
 */
function getRegisterError(error: unknown): GlobalError {
  if (error instanceof ApiError && error.status === 409) {
    const detail = error.problem?.detail?.trim()
    if (detail) return { title: detail }
  }
  return {
    title: getErrorMessage(error),
    text: isNetworkError(error)
      ? 'Vos informations sont conservées. Saisissez à nouveau votre mot de passe.'
      : undefined,
  }
}
