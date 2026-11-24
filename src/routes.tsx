import type { RouteObject } from 'react-router'
import { RequireAuth } from './auth/RequireAuth'
import { RequireRole } from './auth/RequireRole'
import { Layout } from './components/Layout'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { RouteErrorPage } from './pages/RouteErrorPage'
import { UnderConstructionPage } from './pages/UnderConstructionPage'

// Écrans E-01 à E-12 : DOC-03 §1. Les gardes ne sont qu'un confort d'affichage,
// l'API reste seule juge des droits.
export const routes: RouteObject[] = [
  {
    element: <Layout />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'connexion', element: <LoginPage /> },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <RequireRole role="JOUEUR" />,
            children: [
              { path: 'mon-espace', element: <UnderConstructionPage title="Mon espace" /> },
            ],
          },
          {
            element: <RequireRole role="ORGANISATEUR" />,
            children: [
              {
                path: 'organisateur',
                element: <UnderConstructionPage title="Tableau de bord Organisateur" />,
              },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
