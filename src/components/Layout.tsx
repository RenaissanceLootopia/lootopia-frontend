import { useEffect } from 'react'
import { Link, Outlet, useNavigate } from 'react-router'
import { setSessionExpiredHandler } from '../api/httpClient'
import { useAuth } from '../auth/useAuth'

export function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    setSessionExpiredHandler(() => navigate('/connexion', { replace: true }))
  }, [navigate])

  async function handleLogout() {
    await logout()
    navigate('/connexion')
  }

  return (
    <>
      <a className="skip-link" href="#contenu">
        Aller au contenu
      </a>
      <header className="site-header">
        <Link to="/" className="brand">
          Lootopia
        </Link>
        <div className="session-zone">
          {user ? (
            <button type="button" onClick={handleLogout}>
              Se déconnecter
            </button>
          ) : (
            <Link to="/connexion">Se connecter</Link>
          )}
        </div>
      </header>
      <main id="contenu" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="site-footer">
        <p>Lootopia, prototype pour Out of Cache</p>
      </footer>
    </>
  )
}
