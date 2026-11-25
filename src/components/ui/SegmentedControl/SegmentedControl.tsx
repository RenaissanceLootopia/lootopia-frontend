import { useId, type ReactNode } from 'react'
import { cx } from '../cx'
import type { Icon } from '../types'
import './SegmentedControl.css'

export interface SegmentOption<T extends string> {
  value: T
  label: string
  icon?: Icon
}

export interface SegmentedControlProps<T extends string> {
  legend: ReactNode
  name: string
  options: SegmentOption<T>[]
  value: T
  onChange: (value: T) => void
  help?: ReactNode
  className?: string
}

/** Sélecteur segmenté : boutons radio côte à côte (flèches du clavier pour changer). */
export function SegmentedControl<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
  help,
  className,
}: SegmentedControlProps<T>) {
  const helpId = `${useId()}-aide`
  return (
    <fieldset className={cx('segmented', className)} aria-describedby={help ? helpId : undefined}>
      <legend className="segmented__legend">{legend}</legend>
      <div className="segmented__options">
        {options.map(({ value: optionValue, label, icon: OptionIcon }) => (
          <label className="segmented__option" key={optionValue}>
            <input
              className="segmented__input visually-hidden"
              type="radio"
              name={name}
              value={optionValue}
              checked={value === optionValue}
              onChange={() => onChange(optionValue)}
            />
            {OptionIcon && <OptionIcon size={20} aria-hidden="true" />}
            <span>{label}</span>
          </label>
        ))}
      </div>
      {help && (
        <p className="segmented__help" id={helpId}>
          {help}
        </p>
      )}
    </fieldset>
  )
}
