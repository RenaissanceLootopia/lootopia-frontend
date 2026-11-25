import { useEffect } from 'react'
import { Outlet, useNavigate } from 'react-router'
import { setSessionExpiredHandler } from '../../api/httpClient'
import { useAuth } from '../../auth/useAuth'
import { NAV_ITEMS } from '../navigation'
import { SiteFooter, SiteHeader, TabBar } from '../ui'
import './Layout.css'

export interface LayoutProps {
  /** Sans en-tête, pied de page ni barre d'onglets (maquettes : E-02 occupe toute la page). */
  bare?: boolean
}

export function Layout({ bare = false }: LayoutProps) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const navItems = user && !bare ? NAV_ITEMS[user.role] : []

  useEffect(() => {
    setSessionExpiredHandler(() => navigate('/connexion', { replace: true }))
  }, [navigate])

  async function handleLogout() {
    await logout()
    navigate('/connexion')
  }

  return (
    <div className={navItems.length > 0 ? 'app app--with-tabs' : 'app'}>
      {!bare && (
        <>
          <a className="skip-link" href="#contenu">
            Aller au contenu
          </a>
          <SiteHeader navItems={navItems} signedIn={!!user} onLogout={handleLogout} />
        </>
      )}
      <main id="contenu" className="app__main" tabIndex={-1}>
        <Outlet />
      </main>
      {!bare && <SiteFooter />}
      {navItems.length > 0 && <TabBar items={navItems} />}
    </div>
  )
}
