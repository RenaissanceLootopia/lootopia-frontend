import Award from 'lucide-react/icons/award'
import LayoutGrid from 'lucide-react/icons/layout-grid'
import ListChecks from 'lucide-react/icons/list-checks'
import User from 'lucide-react/icons/user'
import type { Role } from '../api/session'
import type { NavItem } from './ui'

/** Navigation principale par rôle (maquettes, inventaire « En-tête du site »). */
export const NAV_ITEMS: Record<Role, NavItem[]> = {
  JOUEUR: [
    { to: '/catalogue', label: 'Catalogue', icon: LayoutGrid },
    { to: '/mon-espace', label: 'Mon espace', icon: Award },
    { to: '/profil', label: 'Profil', icon: User },
  ],
  ORGANISATEUR: [
    { to: '/organisateur', label: 'Mes chasses', icon: ListChecks },
    { to: '/profil', label: 'Profil', icon: User },
  ],
}
