import { useLocation } from 'react-router'
import { Message, Page, PageHeader } from '../components/ui'

interface LoginFlashState {
  flash?: string
}

export function LoginPage() {
  const location = useLocation()
  const flash = (location.state as LoginFlashState | null)?.flash
  return (
    <Page>
      <PageHeader title="Connexion" intro="Le formulaire de connexion arrive bientôt." />
      {flash && <Message tone="success" title={flash} />}
    </Page>
  )
}
