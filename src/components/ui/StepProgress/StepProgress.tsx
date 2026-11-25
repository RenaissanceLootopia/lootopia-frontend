import { useId } from 'react'
import { cx } from '../cx'
import './StepProgress.css'

export interface StepProgressProps {
  /** Nombre total d'étapes de la chasse. */
  total: number
  /** Étapes déjà validées ; l'étape en cours est la suivante. */
  completed: number
  /** Texte au-dessus de la barre, « Étape n sur N » par défaut. */
  label?: string
  className?: string
}

/** Progression d'étapes : texte et barre segmentée (validée, en cours, à venir). Rien sans étape. */
export function StepProgress({ total, completed, label, className }: StepProgressProps) {
  const labelId = useId()
  if (!Number.isFinite(total) || total < 1) return null
  const done = Math.min(Math.max(completed, 0), total)
  const current = Math.min(done + 1, total)
  const text =
    label ??
    (done >= total ? `${total} étapes sur ${total} validées` : `Étape ${current} sur ${total}`)
  return (
    <div className={cx('step-progress', className)}>
      <p className="step-progress__label" id={labelId}>
        {text}
      </p>
      <div
        className="step-progress__bar"
        role="progressbar"
        aria-labelledby={labelId}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={current}
        aria-valuetext={text}
      >
        {Array.from({ length: total }, (_, index) => (
          <span
            key={index}
            className={cx(
              'step-progress__segment',
              index < done && 'step-progress__segment--done',
              index === done && done < total && 'step-progress__segment--current',
            )}
          />
        ))}
      </div>
    </div>
  )
}
