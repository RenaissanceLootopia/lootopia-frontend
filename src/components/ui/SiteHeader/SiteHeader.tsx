import LogOut from 'lucide-react/icons/log-out'
import { Link, NavLink } from 'react-router'
import { Button, ButtonLink } from '../Button/Button'
import { Logo } from '../Logo/Logo'
import type { Icon } from '../types'
import './SiteHeader.css'

export interface NavItem {
  to: string
  label: string
  /** Icône de 24 px de la barre d'onglets mobile. */
  icon: Icon
}

export interface SiteHeaderProps {
  /** Liens de la navigation principale ; vide pour un visiteur. */
  navItems: NavItem[]
  /** Connecté : bouton de déconnexion ; sinon liens de connexion et d'inscription. */
  signedIn: boolean
  /** Session en cours de restauration : ni déconnexion ni connexion tant qu'on ne sait pas. */
  sessionPending?: boolean
  onLogout?: () => void
  /** Nom du repère de navigation, distinct quand plusieurs en-têtes sont affichés (démonstration). */
  navLabel?: string
}

/**
 * En-tête du site. Mobile : logo de 140 px et zone de session. À partir de 48 rem : logo de
 * 160 px et navigation principale (la barre d'onglets du bas prend le relais en dessous).
 */
export function SiteHeader({
  navItems,
  signedIn,
  sessionPending = false,
  onLogout,
  navLabel = 'Navigation principale',
}: SiteHeaderProps) {
  return (
    <header className="site-header">
      <Link to="/" className="site-header__brand">
        <Logo width={160} alt="Lootopia, accueil" className="site-header__logo" />
      </Link>
      {navItems.length > 0 && (
        <nav className="site-header__nav" aria-label={navLabel}>
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} className="site-header__link">
              {item.label}
            </NavLink>
          ))}
        </nav>
      )}
      <div className="site-header__session">
        {sessionPending ? null : signedIn ? (
          <Button
            variant="secondary"
            compact
            icon={LogOut}
            className="site-header__logout"
            onClick={onLogout}
          >
            <span className="site-header__logout-label">Se déconnecter</span>
          </Button>
        ) : (
          <>
            <Link to="/connexion">Se connecter</Link>
            <ButtonLink
              to="/inscription"
              variant="secondary"
              compact
              className="site-header__signup"
            >
              Créer un compte
            </ButtonLink>
          </>
        )}
      </div>
    </header>
  )
}

/** Barre d'onglets du bas, affichée seulement sous 48 rem. */
export function TabBar({
  items,
  label = 'Navigation principale',
  fixed = true,
}: {
  items: NavItem[]
  label?: string
  /** Fixée en bas de l'écran (site) ou dans le flux (démonstration). */
  fixed?: boolean
}) {
  return (
    <nav className={fixed ? 'tab-bar tab-bar--fixed' : 'tab-bar'} aria-label={label}>
      {items.map(({ to, label: itemLabel, icon: ItemIcon }) => (
        <NavLink key={to} to={to} className="tab-bar__link">
          <ItemIcon size={24} aria-hidden="true" />
          <span>{itemLabel}</span>
        </NavLink>
      ))}
    </nav>
  )
}

/** Pied de page : une ligne sur grand écran, empilé sur mobile ; Confidentialité toujours présent. */
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <span>Lootopia, chasses au trésor par étapes</span>
      <Link to="/confidentialite">Confidentialité</Link>
    </footer>
  )
}
