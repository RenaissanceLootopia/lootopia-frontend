import { Link } from 'react-router'
import { MESSAGES } from '../api/errors'

/** Affichée quand un écran plante, pour ne jamais laisser une page blanche. */
export function RouteErrorPage() {
  return (
    <main id="contenu" className="route-error">
      <h1>Oups</h1>
      <p>{MESSAGES.internal}</p>
      <p>
        <Link to="/">Retour à l'accueil</Link>
      </p>
    </main>
  )
}
