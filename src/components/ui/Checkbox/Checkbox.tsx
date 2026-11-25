import Check from 'lucide-react/icons/check'
import CircleX from 'lucide-react/icons/circle-x'
import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'
import './Checkbox.css'

export interface CheckboxProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'className'
> {
  /** Libellé cliquable à droite de la case. */
  label: ReactNode
  help?: ReactNode
  error?: string
  className?: string
}

/** Case de 20 px dans une cible de 44 px ; la vraie case native reste la cible du clavier. */
export function Checkbox({ label, help, error, id, className, ...input }: CheckboxProps) {
  const generated = useId()
  const inputId = id ?? `case-${generated}`
  const helpId = `${inputId}-aide`
  const errorId = `${inputId}-erreur`
  const described = [help ? helpId : null, error ? errorId : null].filter(Boolean).join(' ')
  return (
    <div className={cx('checkbox', error && 'checkbox--invalid', className)}>
      <label className="checkbox__label" htmlFor={inputId}>
        <input
          {...input}
          id={inputId}
          type="checkbox"
          className="checkbox__input visually-hidden"
          aria-invalid={error ? true : undefined}
          aria-describedby={described || undefined}
        />
        <span className="checkbox__box" aria-hidden="true">
          <Check size={14} strokeWidth={3} />
        </span>
        <span>{label}</span>
      </label>
      {help && (
        <p className="checkbox__help" id={helpId}>
          {help}
        </p>
      )}
      {error && (
        <p className="checkbox__error" id={errorId}>
          <CircleX size={16} aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  )
}
