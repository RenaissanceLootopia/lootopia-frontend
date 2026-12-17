import ArrowDown from 'lucide-react/icons/arrow-down'
import ArrowUp from 'lucide-react/icons/arrow-up'
import CircleX from 'lucide-react/icons/circle-x'
import Flag from 'lucide-react/icons/flag'
import Hash from 'lucide-react/icons/hash'
import Pencil from 'lucide-react/icons/pencil'
import Puzzle from 'lucide-react/icons/puzzle'
import Trash2 from 'lucide-react/icons/trash-2'
import type { ReactNode } from 'react'
import type { MissingItem } from '../../api/organizerHunts'
import type { OrganizerStep } from '../../api/organizerSteps'
import { IconButton, Tag } from '../../components/ui'
import { STEP_TYPE_LABELS, stepMissingLabel } from './stepForm'

export type StepAction = 'up' | 'down' | 'edit' | 'delete'

interface StepRowProps {
  step: OrganizerStep
  /** Dernière étape : objectif final, Descendre désactivé. */
  last: boolean
  /** Ce qui manque à cette étape pour publier (liste missing de la chasse). */
  missing: MissingItem[]
  /** Chasse hors brouillon ou refusée par l'API : ligne sans boutons. */
  readOnly: boolean
  /** Formulaire de l'étape ouvert sous la ligne. */
  open: boolean
  /** Une écriture est en cours : aucune action. */
  busy: boolean
  /** Un formulaire d'étape est ouvert : seule sa propre ligne reste modifiable. */
  formOpen: boolean
  /** Aide expliquant pourquoi les actions sont désactivées pendant qu'un formulaire est ouvert. */
  helpId: string
  onAction: (action: StepAction) => void
  /** Formulaire affiché sous la ligne quand elle est ouverte. */
  children?: ReactNode
}

/** Ligne d'étape de la maquette E-09 (`ligne-etape`) : numéro, titre, étiquettes, manques, actions. */
export function StepRow({
  step,
  last,
  missing,
  readOnly,
  open,
  busy,
  formOpen,
  helpId,
  onAction,
  children,
}: StepRowProps) {
  const n = step.position
  // L'API peut renvoyer un type null sur un brouillon, malgré le contrat.
  const type = step.type ?? null
  const blocked = busy || formOpen
  const help = formOpen ? helpId : undefined
  return (
    <li className={open ? 'step-row step-row--open' : 'step-row'} data-step-id={step.id}>
      <span className="step-row__number" aria-hidden="true">
        {n}
      </span>
      <div className="step-row__info">
        <p className="step-row__title">
          <span className="visually-hidden">Étape {n} : </span>
          {step.title}
        </p>
        {(type || last) && (
          <p className="row">
            {type && <Tag icon={type === 'ENIGME' ? Puzzle : Hash}>{STEP_TYPE_LABELS[type]}</Tag>}
            {last && (
              <Tag icon={Flag} tone="brand">
                Objectif final
              </Tag>
            )}
          </p>
        )}
        {missing.map((item) => (
          <p key={item.code} className="step-row__missing">
            <CircleX size={16} aria-hidden="true" />
            <span>{stepMissingLabel(item)}</span>
          </p>
        ))}
      </div>
      {!readOnly && (
        <div className="step-row__actions">
          <IconButton
            icon={ArrowUp}
            label={`Monter l'étape ${n}`}
            data-action="up"
            disabled={n === 1 || blocked}
            aria-describedby={n === 1 ? undefined : help}
            onClick={() => onAction('up')}
          />
          <IconButton
            icon={ArrowDown}
            label={`Descendre l'étape ${n}`}
            data-action="down"
            disabled={last || blocked}
            aria-describedby={last ? undefined : help}
            onClick={() => onAction('down')}
          />
          <IconButton
            icon={Pencil}
            label={`Modifier l'étape ${n}`}
            data-action="edit"
            aria-expanded={open}
            disabled={busy || (formOpen && !open)}
            aria-describedby={open ? undefined : help}
            onClick={() => onAction('edit')}
          />
          <IconButton
            icon={Trash2}
            label={`Supprimer l'étape ${n}`}
            data-action="delete"
            disabled={blocked}
            aria-describedby={help}
            onClick={() => onAction('delete')}
          />
        </div>
      )}
      {open && children}
    </li>
  )
}
