import CircleX from 'lucide-react/icons/circle-x'
import { useId, type ReactNode } from 'react'
import { cx } from '../cx'
import './ChoiceCards.css'

export interface ChoiceOption<T extends string> {
  value: T
  title: ReactNode
  help?: ReactNode
}

export interface ChoiceCardsProps<T extends string> {
  legend: ReactNode
  /** Nom du groupe de boutons radio (une valeur par formulaire). */
  name: string
  options: ChoiceOption<T>[]
  value?: T
  defaultValue?: T
  onChange?: (value: T) => void
  /** Deux colonnes à partir de 48 rem. */
  columns?: 1 | 2
  help?: ReactNode
  error?: string
  required?: boolean
  className?: string
}

/** Boutons radio présentés en cartes, dans un fieldset avec sa légende. */
export function ChoiceCards<T extends string>({
  legend,
  name,
  options,
  value,
  defaultValue,
  onChange,
  columns = 1,
  help,
  error,
  required,
  className,
}: ChoiceCardsProps<T>) {
  const id = useId()
  const helpId = `${id}-aide`
  const errorId = `${id}-erreur`
  const described = [help ? helpId : null, error ? errorId : null].filter(Boolean).join(' ')
  return (
    <fieldset
      className={cx('choice-cards', error && 'choice-cards--invalid', className)}
      aria-describedby={described || undefined}
      aria-invalid={error ? true : undefined}
    >
      <legend className="choice-cards__legend">{legend}</legend>
      <div className={cx('choice-cards__options', columns === 2 && 'choice-cards__options--two')}>
        {options.map((option) => (
          <label className="choice-card" key={option.value}>
            <input
              className="choice-card__input visually-hidden"
              type="radio"
              name={name}
              value={option.value}
              required={required}
              checked={value === undefined ? undefined : value === option.value}
              defaultChecked={
                defaultValue === undefined ? undefined : defaultValue === option.value
              }
              onChange={() => onChange?.(option.value)}
            />
            <span className="choice-card__radio" aria-hidden="true" />
            <span className="choice-card__text">
              <span className="choice-card__title">{option.title}</span>
              {option.help && <span className="choice-card__help">{option.help}</span>}
            </span>
          </label>
        ))}
      </div>
      {help && (
        <p className="choice-cards__help" id={helpId}>
          {help}
        </p>
      )}
      {error && (
        <p className="choice-cards__error" id={errorId}>
          <CircleX size={16} aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </fieldset>
  )
}
