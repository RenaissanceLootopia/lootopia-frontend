import Award from 'lucide-react/icons/award'
import Route from 'lucide-react/icons/route'
import Signpost from 'lucide-react/icons/signpost'
import type { ReactNode } from 'react'
import { Logo } from '../Logo/Logo'
import './AuthLayout.css'

const POINTS = [
  { icon: Signpost, text: 'Un indice par étape, une réponse à trouver sur place' },
  { icon: Route, text: 'Votre progression vous suit sur tous vos appareils' },
  { icon: Award, text: 'Un badge à gagner à la fin de chaque chasse' },
]

/**
 * Gabarit de connexion et d'inscription (E-01, E-02). Mobile : colonne centrée avec le logo.
 * À partir de 64 rem : panneau de marque à gauche, formulaire de 28 rem à droite.
 */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="auth-layout">
      <div className="auth-layout__brand">
        <Logo width={220} />
        <p className="auth-layout__tagline">Explorez votre ville, une étape après l'autre.</p>
        <ul className="auth-layout__points">
          {POINTS.map(({ icon: PointIcon, text }) => (
            <li key={text}>
              <PointIcon size={24} aria-hidden="true" />
              <span>{text}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="auth-layout__form">
        <Logo width={160} className="auth-layout__mobile-logo" />
        {children}
      </div>
    </div>
  )
}
