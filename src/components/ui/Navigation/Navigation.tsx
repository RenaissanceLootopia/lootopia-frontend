import ArrowLeft from 'lucide-react/icons/arrow-left'
import ChevronRight from 'lucide-react/icons/chevron-right'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { cx } from '../cx'
import './Navigation.css'

/** Lien retour : flèche gauche et texte souligné. */
export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link className="back-link" to={to}>
      <ArrowLeft size={20} aria-hidden="true" />
      <span>{children}</span>
    </Link>
  )
}

export interface BreadcrumbItem {
  label: string
  /** Absent pour le dernier niveau, la page courante. */
  to?: string
}

/** Fil d'Ariane : le dernier niveau porte aria-current="page" et n'est pas cliquable. */
export function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Fil d'Ariane">
      <ol className="breadcrumb">
        {items.map((item, index) => {
          const last = index === items.length - 1
          return (
            <li key={`${index}-${item.label}`} className="breadcrumb__item">
              {index > 0 && <ChevronRight size={16} aria-hidden="true" />}
              {last || !item.to ? (
                <span aria-current={last ? 'page' : undefined}>{item.label}</span>
              ) : (
                <Link to={item.to}>{item.label}</Link>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export interface TocItem {
  /** id de la section visée, sans #. */
  id: string
  label: string
}

/** Sommaire de page (liens d'ancre) ; la section courante porte aria-current="true". */
export function PageToc({
  items,
  currentId,
  label = 'Sommaire',
}: {
  items: TocItem[]
  currentId?: string
  label?: string
}) {
  return (
    <nav aria-label={label}>
      <ul className="page-toc">
        {items.map((item) => (
          <li key={item.id}>
            <a
              className="page-toc__link"
              href={`#${item.id}`}
              aria-current={item.id === currentId ? 'true' : undefined}
            >
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export interface PageProps {
  children: ReactNode
  /** Centre verticalement le contenu (page d'état). */
  centered?: boolean
  className?: string
}

/** Gabarit de page : marges de 16 px sur mobile, largeur --content-width sur grand écran. */
export function Page({ children, centered, className }: PageProps) {
  return <div className={cx('page', centered && 'page--centered', className)}>{children}</div>
}

export interface PageHeaderProps {
  title: ReactNode
  intro?: ReactNode
  /** Actions à droite du titre sur grand écran, dessous sur mobile. */
  actions?: ReactNode
  /** Au-dessus du titre (lien retour, fil d'Ariane). */
  before?: ReactNode
}

export function PageHeader({ title, intro, actions, before }: PageHeaderProps) {
  return (
    <div className={cx('page-header', !!actions && 'page-header--actions')}>
      <div className="page-header__text">
        {before}
        <h1>{title}</h1>
        {intro && <p className="text-intro">{intro}</p>}
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </div>
  )
}

/** Deux colonnes à partir de 64 rem : contenu et panneau de 20 rem. */
export function TwoColumns({ children, aside }: { children: ReactNode; aside: ReactNode }) {
  return (
    <div className="two-columns">
      <div className="two-columns__main">{children}</div>
      <div className="two-columns__aside">{aside}</div>
    </div>
  )
}

/** Mise en page de document : sommaire de 15 rem et texte de 44 rem au plus. */
export function DocLayout({ toc, children }: { toc: ReactNode; children: ReactNode }) {
  return (
    <div className="doc-layout">
      <div className="doc-layout__toc">{toc}</div>
      <div className="doc-layout__text">{children}</div>
    </div>
  )
}
