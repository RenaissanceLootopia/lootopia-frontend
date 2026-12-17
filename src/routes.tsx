import { Navigate, type RouteObject } from 'react-router'
import { GuestOnly } from './auth/GuestOnly'
import { RequireAuth } from './auth/RequireAuth'
import { RequireRole } from './auth/RequireRole'
import { Layout } from './components/Layout/Layout'
import { Loading } from './components/ui'
import { CatalogPage } from './pages/CatalogPage/CatalogPage'
import { HomePage } from './pages/HomePage/HomePage'
import { HuntEditorPage } from './pages/HuntEditorPage/HuntEditorPage'
import { LoginPage } from './pages/LoginPage/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage/NotFoundPage'
import { OrganizerHuntsPage } from './pages/OrganizerHuntsPage/OrganizerHuntsPage'
import { PrivacyPage } from './pages/PrivacyPage/PrivacyPage'
import { RouteErrorPage } from './pages/RouteErrorPage/RouteErrorPage'
import { SignUpPage } from './pages/SignUpPage/SignUpPage'
import { UnderConstructionPage } from './pages/UnderConstructionPage/UnderConstructionPage'

// Page de démonstration du thème, en développement seulement. La condition porte directement sur
// import.meta.env.DEV pour que le build de production retire l'import et le fichier
// (vérifié après chaque build par scripts/verify-build.ts).
const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: 'demo',
        lazy: async () => ({ Component: (await import('./pages/DemoPage/DemoPage')).DemoPage }),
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
              { path: 'catalogue', element: <CatalogPage /> },
              // E-04 (catalogHuntPath) : détail et Rejoindre au prochain sprint (EF-021, EF-022).
              {
                path: 'catalogue/:huntId',
                element: <UnderConstructionPage title="Détail de la chasse" />,
              },
              { path: 'mon-espace', element: <UnderConstructionPage title="Mon espace" /> },
            ],
          },
          {
            path: 'organisateur',
            element: <RequireRole role="ORGANISATEUR" />,
            children: [
              { index: true, element: <Navigate to="chasses" replace /> },
              { path: 'chasses', element: <OrganizerHuntsPage /> },
              // E-09 : création (NEW_HUNT_PATH) et édition (huntEditorPath) d'une chasse.
              { path: 'chasses/nouvelle', element: <HuntEditorPage /> },
              { path: 'chasses/:huntId', element: <HuntEditorPage /> },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
