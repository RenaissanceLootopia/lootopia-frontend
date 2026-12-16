import ArrowDown from 'lucide-react/icons/arrow-down'
import ArrowLeft from 'lucide-react/icons/arrow-left'
import ArrowUp from 'lucide-react/icons/arrow-up'
import Award from 'lucide-react/icons/award'
import Ban from 'lucide-react/icons/ban'
import Flag from 'lucide-react/icons/flag'
import Globe from 'lucide-react/icons/globe'
import Hash from 'lucide-react/icons/hash'
import LayoutGrid from 'lucide-react/icons/layout-grid'
import Lock from 'lucide-react/icons/lock'
import Moon from 'lucide-react/icons/moon'
import Pencil from 'lucide-react/icons/pencil'
import Plus from 'lucide-react/icons/plus'
import Puzzle from 'lucide-react/icons/puzzle'
import RefreshCw from 'lucide-react/icons/refresh-cw'
import Save from 'lucide-react/icons/save'
import SearchX from 'lucide-react/icons/search-x'
import Sun from 'lucide-react/icons/sun'
import Trash2 from 'lucide-react/icons/trash-2'
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { useSearchParams } from 'react-router'
import { NAV_ITEMS } from '../../components/navigation'
import {
  AnswerTester,
  AuthLayout,
  BackLink,
  Badge,
  Breadcrumb,
  Button,
  ButtonGroup,
  ButtonLink,
  Card,
  Checkbox,
  ChoiceCards,
  Countdown,
  DocLayout,
  EmptyState,
  focusFirstInvalid,
  IconButton,
  LinkCard,
  Loading,
  Message,
  Modal,
  Page,
  PageHeader,
  PageToc,
  PasswordField,
  SiteFooter,
  SiteHeader,
  Skeleton,
  SkeletonCard,
  StatusPage,
  StatusPill,
  StepHeader,
  StepProgress,
  TabBar,
  Tag,
  TextAreaField,
  TextField,
  ThemeSwitcher,
  TwoColumns,
} from '../../components/ui'
import { useTheme } from '../../theme/useTheme'
import './DemoPage.css'

const SECTIONS = [
  { id: 'demo-typographie', label: 'Typographie' },
  { id: 'demo-actions', label: 'Actions' },
  { id: 'demo-formulaires', label: 'Formulaires' },
  { id: 'demo-retours', label: 'Retours et états' },
  { id: 'demo-structure', label: 'Structure et navigation' },
  { id: 'demo-jeu', label: 'Contenu du jeu' },
]

function normalizeAnswer(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[\s_-]+/g, '')
}

function DemoSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="demo-section" aria-labelledby={`${id}-titre`} id={id}>
      <h2 id={`${id}-titre`}>{title}</h2>
      {children}
    </section>
  )
}

function Example({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card as="section" className="demo-example">
      <h3>{title}</h3>
      {children}
    </Card>
  )
}

/** Cadre pointillé autour d'un aperçu de composant de page (en-tête, onglets, gabarits). */
function Frame({
  label,
  padded = false,
  children,
}: {
  label: string
  /** Marge intérieure pour un contenu qui, dans l'écran réel, est déjà dans une page. */
  padded?: boolean
  children: ReactNode
}) {
  return (
    <figure className="demo-frame">
      <figcaption className="demo-frame__caption">{label}</figcaption>
      <div
        className={
          padded ? 'demo-frame__content demo-frame__content--padded' : 'demo-frame__content'
        }
      >
        {children}
      </div>
    </figure>
  )
}

function ThemeToggle() {
  const { resolvedTheme, setPreference } = useTheme()
  const dark = resolvedTheme === 'dark'
  return (
    <Button
      variant="secondary"
      icon={dark ? Sun : Moon}
      onClick={() => setPreference(dark ? 'light' : 'dark')}
    >
      {dark ? 'Passer en thème clair' : 'Passer en thème sombre'}
    </Button>
  )
}

function BusyButtonExample() {
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!busy) return
    const timer = window.setTimeout(() => setBusy(false), 3000)
    return () => window.clearTimeout(timer)
  }, [busy])
  return (
    <Button busy={busy} icon={Save} onClick={() => setBusy(true)}>
      Enregistrer
    </Button>
  )
}

function CountdownExample() {
  const [until, setUntil] = useState(() => Date.now() + 42_000)
  return (
    <div className="stack">
      <Message tone="warning" title="Trop de tentatives, réessayez dans 1 minute.">
        <Countdown until={until} />
      </Message>
      <ButtonGroup>
        <Button variant="quiet" icon={RefreshCw} onClick={() => setUntil(Date.now() + 42_000)}>
          Relancer le compte à rebours
        </Button>
      </ButtonGroup>
    </div>
  )
}

interface SignInErrors {
  email?: string
  password?: string
  terms?: string
}

/**
 * Motif retenu pour les erreurs de champ : à la soumission, les erreurs s'affichent sous les champs
 * (sans alerte) et le focus va sur le premier champ invalide, qui lit son message.
 */
function ValidationExample() {
  const formRef = useRef<HTMLFormElement>(null)
  const [errors, setErrors] = useState<SignInErrors>({})
  const [sent, setSent] = useState(false)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email') ?? '')
    const next: SignInErrors = {
      email: /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)
        ? undefined
        : 'Saisissez une adresse e-mail valide, par exemple nom@exemple.fr',
      password: data.get('password') ? undefined : 'Saisissez votre mot de passe',
      terms: data.get('terms') ? undefined : 'Cochez cette case pour continuer.',
    }
    // Rendu immédiat des erreurs pour que le focus trouve les champs marqués invalides.
    flushSync(() => {
      setErrors(next)
      setSent(false)
    })
    if (!focusFirstInvalid(formRef.current)) setSent(true)
  }

  return (
    <form ref={formRef} className="stack stack--loose" noValidate onSubmit={handleSubmit}>
      <TextField label="Adresse e-mail" name="email" type="email" error={errors.email} />
      <PasswordField label="Mot de passe" name="password" error={errors.password} />
      <Checkbox label="J'accepte les conditions d'utilisation" name="terms" error={errors.terms} />
      <ButtonGroup>
        <Button type="submit">Se connecter</Button>
      </ButtonGroup>
      {sent && <Message tone="success" title="Formulaire valide (rien n'est envoyé)." />}
    </form>
  )
}

function ModalExample() {
  const [open, setOpen] = useState<'publish' | 'close' | null>(null)
  const close = () => setOpen(null)
  return (
    <>
      <ButtonGroup>
        <Button icon={Globe} onClick={() => setOpen('publish')}>
          Publier la chasse
        </Button>
        <Button variant="danger" icon={Lock} onClick={() => setOpen('close')}>
          Clôturer la chasse
        </Button>
      </ButtonGroup>
      <Modal
        open={open === 'publish'}
        onClose={close}
        title={'Publier «\u00a0La ronde des fontaines\u00a0»\u00a0?'}
        actions={
          <>
            <Button variant="secondary" onClick={close}>
              Annuler
            </Button>
            <Button icon={Globe} onClick={close}>
              Publier la chasse
            </Button>
          </>
        }
      >
        <p>Les joueurs pourront la trouver dans le catalogue et la rejoindre.</p>
      </Modal>
      <Modal
        open={open === 'close'}
        onClose={close}
        title={'Clôturer «\u00a0Les cadrans solaires oubliés\u00a0»\u00a0?'}
        actions={
          <>
            <Button variant="secondary" onClick={close}>
              Annuler
            </Button>
            <Button variant="danger" icon={Lock} onClick={close}>
              Clôturer la chasse
            </Button>
          </>
        }
      >
        <p>
          Plus aucun joueur ne pourra rejoindre cette chasse. Les joueurs en cours pourront la
          terminer.
        </p>
        <p className="text-strong">Cette action est définitive.</p>
      </Modal>
    </>
  )
}

export function DemoPage() {
  const reasonId = useId()
  const [searchParams] = useSearchParams()
  const { setPreference } = useTheme()
  const requestedTheme = searchParams.get('theme')

  // ?theme=dark ou ?theme=light : ouvre la démonstration directement dans un thème (captures).
  useEffect(() => {
    if (requestedTheme === 'light' || requestedTheme === 'dark') setPreference(requestedTheme)
  }, [requestedTheme, setPreference])

  return (
    <Page className="demo-page">
      <PageHeader
        title="Démonstration du thème"
        intro="Page de développement : chaque composant de base dans ses états, en thème clair et en thème sombre. Elle n'existe pas dans le build de production."
        actions={<ThemeToggle />}
      />

      <Card>
        <ThemeSwitcher />
      </Card>

      <PageToc items={SECTIONS} label="Sections de la démonstration" />

      <DemoSection id="demo-typographie" title="Typographie">
        <Example title="Titres et texte">
          <p className="demo-heading-1">Titre de niveau 1 (Outfit 600)</p>
          <h2>Titre de niveau 2</h2>
          <h3>Titre de niveau 3</h3>
          <h4>Titre de niveau 4</h4>
          <p className="text-intro">
            Texte d'introduction ou énoncé d'un indice, en 18 px, interligne 1,5.
          </p>
          <p>
            Texte courant en Public Sans 400, avec un passage <strong>en graisse 600</strong> et un{' '}
            <a href="#demo-typographie">lien souligné</a>.
          </p>
          <p className="text-sm text-muted">Aide de champ, légende ou métadonnée en 14 px.</p>
        </Example>
      </DemoSection>

      <DemoSection id="demo-actions" title="Actions">
        <Example title="Boutons au repos (survol et enfoncé à la souris)">
          <ButtonGroup>
            <Button>Rejoindre la chasse</Button>
            <Button variant="secondary" icon={Save}>
              Enregistrer le pseudo
            </Button>
            <Button variant="danger" icon={Trash2}>
              Supprimer mon compte
            </Button>
            <Button variant="quiet">Afficher plus de chasses</Button>
          </ButtonGroup>
        </Example>
        <Example title="Focus clavier">
          <p className="text-sm text-muted">
            Anneau de focus figé pour la démonstration ; au clavier, il apparaît avec Tab.
          </p>
          <ButtonGroup>
            <Button className="demo-focus">Principal</Button>
            <Button variant="secondary" className="demo-focus">
              Secondaire
            </Button>
            <Button variant="quiet" className="demo-focus">
              Discret
            </Button>
          </ButtonGroup>
        </Example>
        <Example title="Désactivés">
          <ButtonGroup>
            <Button disabled>Principal</Button>
            <Button variant="secondary" disabled>
              Secondaire
            </Button>
            <Button variant="danger" disabled>
              Suppression
            </Button>
            <Button variant="quiet" disabled>
              Discret
            </Button>
          </ButtonGroup>
          <div className="stack stack--tight">
            <Button fullWidth disabled aria-describedby={reasonId}>
              Créer mon compte
            </Button>
            <p className="text-sm text-muted" id={reasonId}>
              Cochez les deux cases pour créer votre compte.
            </p>
          </div>
        </Example>
        <Example title="Envoi en cours">
          <ButtonGroup>
            <Button busy icon={Save}>
              Valider
            </Button>
            <Button variant="secondary" busy>
              Enregistrer les informations
            </Button>
            <BusyButtonExample />
          </ButtonGroup>
          <p className="text-sm text-muted">
            Le troisième bouton passe en envoi pendant 3 secondes quand on le choisit.
          </p>
        </Example>
        <Example title="Compact, pleine largeur, lien en forme de bouton">
          <ButtonGroup>
            <Button compact icon={Plus}>
              Ajouter une étape
            </Button>
            <ButtonLink to="/demo" variant="secondary" compact>
              Créer un compte
            </ButtonLink>
          </ButtonGroup>
          <Button fullWidth>Se connecter</Button>
          <ButtonGroup stack>
            <ButtonLink to="/demo" icon={LayoutGrid}>
              Voir le catalogue
            </ButtonLink>
            <Button variant="secondary">Empilés sous 48 rem</Button>
          </ButtonGroup>
        </Example>
        <Example title="Boutons icône et bouton nu">
          <ButtonGroup>
            <IconButton icon={ArrowUp} label="Monter l'étape 2" />
            <IconButton icon={ArrowDown} label="Descendre l'étape 2" />
            <IconButton icon={Pencil} label="Modifier l'étape 2" />
            <IconButton icon={Trash2} label="Supprimer l'étape 2" />
            <IconButton icon={ArrowUp} label="Monter l'étape 1" disabled />
            <IconButton icon={Pencil} label="Mode édition" pressed />
            <IconButton icon={ArrowLeft} label="Retour à la chasse" variant="bare" />
            <IconButton icon={ArrowLeft} label="Retour indisponible" variant="bare" disabled />
          </ButtonGroup>
        </Example>
        <Example title="Groupe aligné à droite">
          <ButtonGroup align="end">
            <Button variant="secondary">Annuler</Button>
            <Button>Publier la chasse</Button>
          </ButtonGroup>
        </Example>
      </DemoSection>

      <DemoSection id="demo-formulaires" title="Formulaires">
        <Example title="Champs de saisie">
          <TextField label="Adresse e-mail" type="email" autoComplete="email" />
          <TextField
            label="Pseudo"
            requirement="required"
            help="3 à 20 caractères : lettres, chiffres, _ ou -."
            defaultValue="camille_rando"
          />
          <TextField label="Lieu" requirement="optional" maxChars={100} />
          <TextField
            label="Adresse e-mail"
            type="email"
            defaultValue="camille@exemple"
            error="Saisissez une adresse e-mail valide, par exemple nom@exemple.fr"
          />
          <TextField
            label="Libellé du badge"
            help="Ne pourra plus être modifié après la publication."
            defaultValue="Gardien des fontaines"
            readOnly
          />
          <TextField label="Champ désactivé" defaultValue="Indisponible" disabled />
        </Example>
        <Example title="Compteur et zone de texte">
          <TextField
            label="Titre"
            requirement="required"
            maxChars={100}
            defaultValue="La ronde des fontaines"
          />
          <TextAreaField
            label="Indice"
            requirement="required"
            maxChars={60}
            defaultValue="Sur la place du Marché, trois dauphins crachent l'eau depuis 1789."
            error="60 caractères au maximum"
          />
          <TextAreaField label="Description" help="Nécessaire pour publier." maxChars={2000} />
        </Example>
        <Example title="Validation à la soumission">
          <p className="text-sm text-muted">
            Envoyez le formulaire vide : les erreurs s'affichent sous les champs et le focus va sur
            le premier champ invalide.
          </p>
          <ValidationExample />
        </Example>
        <Example title="Mot de passe">
          <PasswordField label="Mot de passe" autoComplete="current-password" />
          <PasswordField
            label="Mot de passe"
            autoComplete="current-password"
            error="Saisissez votre mot de passe"
          />
        </Example>
        <Example title="Cases à cocher">
          <Checkbox label="J'accepte les conditions d'utilisation" />
          <Checkbox label="J'ai 15 ans ou plus" defaultChecked />
          <Checkbox
            label="J'accepte les conditions d'utilisation"
            error="Cochez cette case pour créer votre compte."
          />
          <Checkbox label="Case désactivée" disabled />
          <Checkbox label="Case cochée et désactivée" disabled defaultChecked />
        </Example>
        <Example title="Choix en carte">
          <ChoiceCards
            legend="Je souhaite"
            name="demo-role"
            defaultValue="player"
            help="Le rôle ne pourra plus être modifié ensuite."
            options={[
              { value: 'player', title: 'Participer à des chasses', help: 'Rôle Joueur' },
              {
                value: 'organizer',
                title: 'Créer et publier des chasses',
                help: 'Rôle Organisateur',
              },
            ]}
          />
          <ChoiceCards
            legend="Type d'étape"
            name="demo-type"
            columns={2}
            error="Choisissez le type de l'étape."
            options={[
              { value: 'riddle', title: 'Énigme', help: 'Une question, une réponse à saisir' },
              { value: 'code', title: 'Code de lieu', help: 'Un code affiché sur place' },
            ]}
          />
        </Example>
        <Example title="Sélecteur segmenté (choix du thème)">
          <ThemeSwitcher />
        </Example>
        <Example title="Test de réponse">
          <p className="text-sm text-muted">Réponse attendue : «&nbsp;Halle 1854&nbsp;».</p>
          <AnswerTester
            onTest={(answer) => normalizeAnswer(answer) === normalizeAnswer('Halle 1854')}
          />
        </Example>
      </DemoSection>

      <DemoSection id="demo-retours" title="Retours et états">
        <Example title="Messages d'état">
          <Message
            tone="error"
            title="Connexion impossible, vérifiez votre réseau ou réessayez dans une minute"
            actions={
              <Button variant="secondary" compact icon={RefreshCw}>
                Réessayer
              </Button>
            }
          />
          <Message tone="success" title="Pseudo enregistré." />
          <Message tone="warning" title="3 étapes sans indice">
            Ajoutez un indice à chaque étape avant de publier.
          </Message>
          <Message tone="info" title="Le service démarre">
            Cela peut prendre jusqu'à 30 secondes.
          </Message>
        </Example>
        <Example title="Compte à rebours">
          <CountdownExample />
        </Example>
        <Example title="Chargement et squelettes">
          <Loading />
          <Skeleton shape="title" />
          <Skeleton shape="medium" />
          <Skeleton shape="short" />
          <Skeleton shape="field" />
          <Skeleton shape="block" />
          <SkeletonCard />
        </Example>
        <Example title="État vide">
          <EmptyState
            icon={Award}
            title="Vous n'avez pas encore de badge"
            action={
              <ButtonLink to="/demo" icon={LayoutGrid}>
                Voir le catalogue
              </ButtonLink>
            }
          >
            Terminez une chasse pour en obtenir un.
          </EmptyState>
        </Example>
        <Example title="Pages d'état (titre de niveau 1 dans l'écran réel, 4 ici)">
          <Frame label="Accès refusé (403)" padded>
            <StatusPage
              headingLevel={4}
              icon={Ban}
              tone="error"
              title="Accès refusé"
              lead="Vous n'avez pas accès à cette page"
              action={<ButtonLink to="/demo">Retour à mes chasses</ButtonLink>}
            >
              Cette page est réservée à un autre type de compte.
            </StatusPage>
          </Frame>
          <Frame label="Introuvable (404)" padded>
            <StatusPage
              headingLevel={4}
              icon={SearchX}
              title="Chasse introuvable"
              lead="Cette chasse n'existe pas ou n'est plus disponible"
              action={<ButtonLink to="/demo">Voir le catalogue</ButtonLink>}
            />
          </Frame>
        </Example>
        <Example title="Fenêtre modale">
          <p className="text-sm text-muted">
            Le focus va sur «&nbsp;Annuler&nbsp;», reste dans la fenêtre avec Tab, Échap ferme.
          </p>
          <ModalExample />
        </Example>
      </DemoSection>

      <DemoSection id="demo-structure" title="Structure et navigation">
        <Example title="En-tête du site">
          <Frame label="Visiteur">
            <SiteHeader navItems={[]} signedIn={false} navLabel="Aperçu visiteur" />
          </Frame>
          <Frame label="Joueur connecté">
            <SiteHeader
              navItems={NAV_ITEMS.JOUEUR}
              signedIn
              navLabel="Aperçu de la navigation Joueur"
            />
          </Frame>
          <Frame label="Organisateur connecté">
            <SiteHeader
              navItems={NAV_ITEMS.ORGANISATEUR}
              signedIn
              navLabel="Aperçu de la navigation Organisateur"
            />
          </Frame>
        </Example>
        <Example title="Barre d'onglets mobile (fixée en bas sous 48 rem)">
          <Frame label="Joueur">
            <TabBar items={NAV_ITEMS.JOUEUR} fixed={false} label="Aperçu des onglets Joueur" />
          </Frame>
        </Example>
        <Example title="En-tête d'étape">
          <Frame label="Étape 3 sur 5">
            <StepHeader huntName="La ronde des fontaines" backTo="/demo" total={5} completed={2} />
          </Frame>
          <Frame label="Chargement">
            <StepHeader huntName="La ronde des fontaines" backTo="/demo" loading />
          </Frame>
        </Example>
        <Example title="Pied de page">
          <Frame label="Pied de page">
            <SiteFooter />
          </Frame>
        </Example>
        <Example title="Lien retour, fil d'Ariane et sommaire">
          <BackLink to="/demo">Retour au catalogue</BackLink>
          <Breadcrumb
            items={[
              { label: 'Mes chasses', to: '/demo' },
              { label: 'La ronde des fontaines', to: '/demo' },
              { label: 'Suivi' },
            ]}
          />
          <PageToc
            label="Aperçu du sommaire"
            currentId="demo-responsable"
            items={[
              { id: 'demo-responsable', label: 'Responsable du traitement' },
              { id: 'demo-donnees', label: 'Données collectées' },
              { id: 'demo-droits', label: 'Vos droits' },
            ]}
          />
        </Example>
        <Example title="Gabarits de page">
          <Frame label="Deux colonnes (à partir de 64 rem)" padded>
            <TwoColumns aside={<Card>Panneau de 20 rem</Card>}>
              <Card>Contenu principal</Card>
            </TwoColumns>
          </Frame>
          <Frame label="Document (sommaire et texte)" padded>
            <DocLayout toc={<p className="text-sm text-muted">Sommaire de 15 rem</p>}>
              <p>Texte de 44 rem au plus, pour des lignes de 70 caractères environ.</p>
            </DocLayout>
          </Frame>
          <Frame label="Connexion et inscription (deux colonnes à partir de 64 rem)">
            <AuthLayout>
              <div className="stack stack--tight">
                <p className="demo-heading-1">Connexion</p>
                <p className="text-muted">Retrouvez vos chasses et votre progression.</p>
              </div>
              <TextField label="Adresse e-mail" type="email" />
              <PasswordField label="Mot de passe" />
              <Button fullWidth>Se connecter</Button>
            </AuthLayout>
          </Frame>
        </Example>
      </DemoSection>

      <DemoSection id="demo-jeu" title="Contenu du jeu">
        <Example title="Pastilles de statut et étiquettes">
          <div className="row">
            <StatusPill status="in-progress" />
            <StatusPill status="completed" />
            <StatusPill status="draft" />
            <StatusPill status="published" />
            <StatusPill status="closed" />
          </div>
          <div className="row">
            <Tag icon={Puzzle}>Énigme</Tag>
            <Tag icon={Hash}>Code de lieu</Tag>
            <Tag icon={Flag} tone="brand">
              Objectif final
            </Tag>
          </div>
        </Example>
        <Example title="Progression d'étapes">
          <StepProgress total={5} completed={0} />
          <StepProgress total={5} completed={2} />
          <StepProgress total={4} completed={4} />
        </Example>
        <Example title="Cartes">
          <LinkCard to="/demo" title="La ronde des fontaines" headingLevel={3}>
            <p className="text-sm text-muted">Centre historique, Saint-Aurèle · 5 étapes</p>
            <div>
              <StatusPill status="in-progress" />
            </div>
          </LinkCard>
          <Card>
            <p className="text-strong">Carte simple</p>
            <p className="text-muted">Surface, contour discret, rayon de 16 px, ombre légère.</p>
          </Card>
        </Example>
        <Example title="Badges">
          <div className="demo-badges">
            <Badge
              name="Gardien des fontaines"
              earnedAt={new Date(2026, 10, 9)}
              size={96}
              animate
            />
            <Badge name="Lecteur de cadrans" earnedAt={new Date(2026, 9, 2)} size={64} />
            <Badge name="Ami des meuniers" size={64} />
            <Badge name="Promeneur" size={48} />
          </div>
        </Example>
      </DemoSection>
    </Page>
  )
}
