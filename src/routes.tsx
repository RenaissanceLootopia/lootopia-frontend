import { Navigate, type RouteObject } from 'react-router'
import { GuestOnly } from './auth/GuestOnly'
import { RequireAuth } from './auth/RequireAuth'
import { RequireRole } from './auth/RequireRole'
import { Layout } from './components/Layout/Layout'
import { Loading } from './components/ui'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { PrivacyPage } from './pages/PrivacyPage'
import { RouteErrorPage } from './pages/RouteErrorPage'
import { SignUpPage } from './pages/SignUpPage'
import { UnderConstructionPage } from './pages/UnderConstructionPage'

// Page de démonstration du thème, en développement seulement. La condition porte directement sur
// import.meta.env.DEV pour que le build de production retire l'import et le fichier
// (vérifié après chaque build par scripts/verify-build.ts).
const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: 'demo',
        lazy: async () => ({ Component: (await import('./pages/demo/DemoPage')).DemoPage }),
      },
    ]
  : []

// Écrans E-01 à E-12 : DOC-03 §1. Les gardes ne sont qu'un confort d'affichage,
// l'API reste seule juge des droits.
export const routes: RouteObject[] = [
  {
    element: <Layout bare />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <GuestOnly />,
        children: [
          { path: 'connexion', element: <LoginPage /> },
          { path: 'inscription', element: <SignUpPage /> },
        ],
      },
    ],
  },
  {
    element: <Layout />,
    errorElement: <RouteErrorPage />,
    HydrateFallback: Loading,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'confidentialite', element: <PrivacyPage /> },
      ...devRoutes,
      {
        element: <RequireAuth />,
        children: [
          { path: 'profil', element: <UnderConstructionPage title="Mon profil" /> },
          {
            element: <RequireRole role="JOUEUR" />,
            children: [
              {
                path: 'catalogue',
                element: <UnderConstructionPage title="Catalogue des chasses" />,
              },
              { path: 'mon-espace', element: <UnderConstructionPage title="Mon espace" /> },
            ],
          },
          {
            path: 'organisateur',
            element: <RequireRole role="ORGANISATEUR" />,
            children: [
              { index: true, element: <Navigate to="chasses" replace /> },
              { path: 'chasses', element: <UnderConstructionPage title="Mes chasses" /> },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
