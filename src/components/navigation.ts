import Award from 'lucide-react/icons/award'
import LayoutGrid from 'lucide-react/icons/layout-grid'
import ListChecks from 'lucide-react/icons/list-checks'
import User from 'lucide-react/icons/user'
import type { Role } from '../api/session'
import type { NavItem } from './ui'

/** Accueil de chaque rôle après la connexion (EF-002). */
export const HOME_PATHS: Record<Role, string> = {
  JOUEUR: '/catalogue',
  ORGANISATEUR: '/organisateur/chasses',
}

/** État de navigation vers E-08 : titre de la chasse qui vient d'être publiée depuis E-09. */
export interface DashboardState {
  published?: string
}

/**
 * Détail d'une chasse du catalogue (E-04). Sous /catalogue pour que l'onglet Catalogue reste
 * actif ; la page est en construction jusqu'au détail et à Rejoindre (EF-021, EF-022).
 */
export function catalogHuntPath(huntId: string) {
  return `${HOME_PATHS.JOUEUR}/${encodeURIComponent(huntId)}`
}

/** Création d'une chasse (E-09). */
export const NEW_HUNT_PATH = '/organisateur/chasses/nouvelle'

/** Édition d'une chasse (E-09), en lecture seule une fois clôturée. */
export function huntEditorPath(huntId: string) {
  return `/organisateur/chasses/${encodeURIComponent(huntId)}`
}

/** Navigation principale par rôle (maquettes, inventaire « En-tête du site »). */
export const NAV_ITEMS: Record<Role, NavItem[]> = {
  JOUEUR: [
    { to: HOME_PATHS.JOUEUR, label: 'Catalogue', icon: LayoutGrid },
    { to: '/mon-espace', label: 'Mon espace', icon: Award },
    { to: '/profil', label: 'Profil', icon: User },
  ],
  ORGANISATEUR: [
    { to: HOME_PATHS.ORGANISATEUR, label: 'Mes chasses', icon: ListChecks },
    { to: '/profil', label: 'Profil', icon: User },
  ],
}
