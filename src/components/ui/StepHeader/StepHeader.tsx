import ArrowLeft from 'lucide-react/icons/arrow-left'
import { Link } from 'react-router'
import { Skeleton } from '../Loading/Loading'
import { StepProgress } from '../StepProgress/StepProgress'
import './StepHeader.css'

export interface StepHeaderProps {
  huntName: string
  /** Lien du bouton retour (détail de la chasse). */
  backTo: string
  backLabel?: string
  total?: number
  completed?: number
  /** Pendant le chargement, le nom reste et la progression devient un squelette. */
  loading?: boolean
}

/** En-tête de l'étape en cours (E-05) : retour, nom de la chasse et progression. */
export function StepHeader({
  huntName,
  backTo,
  backLabel = "Quitter l'étape, retour à la chasse",
  total,
  completed = 0,
  loading = false,
}: StepHeaderProps) {
  return (
    <header className="step-header">
      <div className="step-header__top">
        <Link className="icon-button icon-button--bare" to={backTo} aria-label={backLabel}>
          <ArrowLeft size={24} aria-hidden="true" />
        </Link>
        <p className="step-header__hunt">{huntName}</p>
      </div>
      {loading || total === undefined ? (
        <div className="step-header__skeleton">
          <Skeleton shape="short" />
          <Skeleton />
        </div>
      ) : (
        <StepProgress total={total} completed={completed} />
      )}
    </header>
  )
}
