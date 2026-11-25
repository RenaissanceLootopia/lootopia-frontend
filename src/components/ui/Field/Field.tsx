import CircleX from 'lucide-react/icons/circle-x'
import Eye from 'lucide-react/icons/eye'
import EyeOff from 'lucide-react/icons/eye-off'
import Lock from 'lucide-react/icons/lock'
import {
  useId,
  useState,
  type ChangeEvent,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react'
import { IconButton } from '../Button/Button'
import { cx } from '../cx'
import type { Icon } from '../types'
import './Field.css'

interface FieldOwnProps {
  /** Libellé visible, relié au champ par for et id. */
  label: ReactNode
  /** Ajoute « (obligatoire) » ou « (facultatif) » au libellé. */
  requirement?: 'required' | 'optional'
  /** Aide sous le libellé, lue avec le champ (aria-describedby). */
  help?: ReactNode
  helpIcon?: Icon
  /** Message d'erreur sous le champ : contour 2 px, icône, aria-invalid et aria-describedby. */
  error?: string
  /** Affiche le compteur « n / max » ; le dépassement est signalé sans bloquer la saisie. */
  maxChars?: number
  id?: string
  className?: string
}

interface FieldIds {
  inputId: string
  helpId: string
  errorId: string
  counterId: string
}

function useFieldIds(id?: string): FieldIds {
  const generated = useId()
  const inputId = id ?? `champ-${generated}`
  return {
    inputId,
    helpId: `${inputId}-aide`,
    errorId: `${inputId}-erreur`,
    counterId: `${inputId}-compteur`,
  }
}

interface DescribedByFlags {
  help?: ReactNode
  readOnly?: boolean
  error?: string
  maxChars?: number
}

function describedBy(ids: FieldIds, flags: DescribedByFlags) {
  const list = [
    flags.help || flags.readOnly ? ids.helpId : null,
    flags.error ? ids.errorId : null,
    flags.maxChars !== undefined ? ids.counterId : null,
  ].filter(Boolean)
  return list.length > 0 ? list.join(' ') : undefined
}

function useLength(value: unknown, defaultValue: unknown) {
  const [uncontrolled, setUncontrolled] = useState(() => String(defaultValue ?? '').length)
  const length = value !== undefined && value !== null ? String(value).length : uncontrolled
  return [
    length,
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setUncontrolled(event.target.value.length),
  ] as const
}

interface FieldShellProps extends FieldOwnProps {
  ids: FieldIds
  readOnly?: boolean
  length: number
  children: ReactNode
}

function FieldShell({
  ids,
  label,
  requirement,
  help,
  helpIcon: HelpIcon,
  error,
  maxChars,
  readOnly,
  length,
  className,
  children,
}: FieldShellProps) {
  const over = maxChars !== undefined && length > maxChars
  const ShownHelpIcon = HelpIcon ?? (readOnly ? Lock : undefined)
  return (
    <div
      className={cx('field', error && 'field--invalid', readOnly && 'field--readonly', className)}
    >
      <label className="field__label" htmlFor={ids.inputId}>
        {label}
        {requirement && ' '}
        {requirement && (
          <span className="field__requirement">
            {requirement === 'required' ? '(obligatoire)' : '(facultatif)'}
          </span>
        )}
      </label>
      {(help || readOnly) && (
        <p className={cx('field__help', ShownHelpIcon && 'field__help--icon')} id={ids.helpId}>
          {ShownHelpIcon && <ShownHelpIcon size={16} aria-hidden="true" />}
          <span>{help ?? 'Lecture seule.'}</span>
        </p>
      )}
      {children}
      {(error || maxChars !== undefined) && (
        <div className="field__footer">
          {error && (
            <p className="field__error" id={ids.errorId}>
              <CircleX size={16} aria-hidden="true" />
              <span>{error}</span>
            </p>
          )}
          {maxChars !== undefined && (
            <span
              className={cx('field__counter', over && 'field__counter--over')}
              id={ids.counterId}
            >
              {`${length} / ${maxChars} `}
              <span className="visually-hidden">
                {over ? 'caractères, limite dépassée' : 'caractères'}
              </span>
            </span>
          )}
        </div>
      )}
    </div>
  )
}

export interface TextFieldProps
  extends FieldOwnProps, Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'className'> {
  type?: 'text' | 'email' | 'search' | 'tel' | 'url' | 'number'
}

/** Champ de saisie d'une ligne avec libellé, aide, erreur et compteur facultatifs. */
export function TextField(props: TextFieldProps) {
  const {
    label,
    requirement,
    help,
    helpIcon,
    error,
    maxChars,
    id,
    className,
    type = 'text',
    onChange,
    ...input
  } = props
  const ids = useFieldIds(id)
  const [length, trackLength] = useLength(input.value, input.defaultValue)
  return (
    <FieldShell
      {...{ ids, label, requirement, help, helpIcon, error, maxChars, className, length }}
      readOnly={input.readOnly}
    >
      <input
        {...input}
        id={ids.inputId}
        type={type}
        className="field__input"
        aria-invalid={error ? true : undefined}
        aria-required={requirement === 'required' || undefined}
        aria-describedby={describedBy(ids, props)}
        onChange={(event) => {
          trackLength(event)
          onChange?.(event)
        }}
      />
    </FieldShell>
  )
}

export type PasswordFieldProps = Omit<TextFieldProps, 'type' | 'maxChars'>

/** Mot de passe avec bascule « Afficher le mot de passe » (aria-pressed). */
export function PasswordField(props: PasswordFieldProps) {
  const { label, requirement, help, helpIcon, error, id, className, ...input } = props
  const ids = useFieldIds(id)
  const [visible, setVisible] = useState(false)
  return (
    <FieldShell
      {...{ ids, label, requirement, help, helpIcon, error, className }}
      readOnly={input.readOnly}
      length={0}
    >
      <div className="field__row">
        <input
          {...input}
          id={ids.inputId}
          type={visible ? 'text' : 'password'}
          className="field__input"
          aria-invalid={error ? true : undefined}
          aria-required={requirement === 'required' || undefined}
          aria-describedby={describedBy(ids, props)}
        />
        <IconButton
          icon={visible ? EyeOff : Eye}
          label="Afficher le mot de passe"
          pressed={visible}
          aria-controls={ids.inputId}
          disabled={input.disabled}
          onClick={() => setVisible((shown) => !shown)}
        />
      </div>
    </FieldShell>
  )
}

export interface TextAreaFieldProps
  extends FieldOwnProps, Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id' | 'className'> {}

/** Zone de texte sur plusieurs lignes, redimensionnable en hauteur. */
export function TextAreaField(props: TextAreaFieldProps) {
  const { label, requirement, help, helpIcon, error, maxChars, id, className, onChange, ...area } =
    props
  const ids = useFieldIds(id)
  const [length, trackLength] = useLength(area.value, area.defaultValue)
  return (
    <FieldShell
      {...{ ids, label, requirement, help, helpIcon, error, maxChars, className, length }}
      readOnly={area.readOnly}
    >
      <textarea
        rows={4}
        {...area}
        id={ids.inputId}
        className="field__input field__input--multiline"
        aria-invalid={error ? true : undefined}
        aria-required={requirement === 'required' || undefined}
        aria-describedby={describedBy(ids, props)}
        onChange={(event) => {
          trackLength(event)
          onChange?.(event)
        }}
      />
    </FieldShell>
  )
}
