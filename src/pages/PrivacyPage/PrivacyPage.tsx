import { DocLayout, Page, PageHeader, PageToc } from '../../components/ui'
import './PrivacyPage.css'

const SECTIONS = [
  { id: 'responsable', label: 'Responsable du traitement' },
  { id: 'donnees', label: 'Données collectées' },
  { id: 'finalites', label: 'Finalités et bases légales' },
  { id: 'durees', label: 'Durées de conservation' },
  { id: 'destinataires', label: 'Destinataires' },
  { id: 'droits', label: 'Vos droits' },
  { id: 'suppression', label: 'Supprimer mon compte' },
  { id: 'reclamation', label: 'Réclamation' },
  { id: 'cookies', label: 'Cookies et traceurs' },
  { id: 'age', label: 'Âge minimum' },
]

const CONTACT_EMAIL = 'confidentialite@lootopia.example'

export function PrivacyPage() {
  return (
    <Page className="privacy">
      <PageHeader
        title="Confidentialité"
        intro="Quelles données Lootopia collecte, pourquoi, combien de temps elles sont gardées et comment exercer vos droits."
      />
      <p className="text-sm text-muted">Mise à jour le 24 novembre 2026</p>
      <DocLayout toc={<PageToc items={SECTIONS} label="Sur cette page" />}>
        <section id="responsable">
          <h2>Responsable du traitement</h2>
          <p>
            Lootopia est un prototype réalisé par une équipe projet de quatre étudiants. Pour toute
            question sur vos données, écrivez à{' '}
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
          </p>
        </section>
        <section id="donnees">
          <h2>Données collectées</h2>
          <ul>
            <li>Votre adresse e-mail, qui sert d'identifiant de connexion.</li>
            <li>
              Votre pseudo, affiché dans le jeu et dans le suivi des chasses que vous rejoignez.
            </li>
            <li>
              Votre mot de passe, jamais conservé en clair : seule une empreinte est gardée, qui ne
              permet pas de le retrouver.
            </li>
            <li>La date à laquelle vous avez accepté les conditions d'utilisation.</li>
            <li>
              Votre progression, vos tentatives (juste ou fausse, sans le texte saisi) et vos
              badges.
            </li>
            <li>Les événements de sécurité : connexions et accès refusés, sans adresse IP.</li>
          </ul>
          <p>
            <strong>Nous ne collectons pas</strong> : nom, prénom, date de naissance, position,
            texte de vos réponses, appareil utilisé.
          </p>
        </section>
        <section id="finalites">
          <h2>Finalités et bases légales</h2>
          <div className="privacy__table">
            <table>
              <thead>
                <tr>
                  <th scope="col">Pourquoi</th>
                  <th scope="col">Base légale</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Créer votre compte et vous faire jouer</td>
                  <td>Exécution du contrat (RGPD, art. 6.1.b)</td>
                </tr>
                <tr>
                  <td>Sécuriser le service (journal des événements)</td>
                  <td>Intérêt légitime (art. 6.1.f)</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            La case cochée à l'inscription vaut acceptation des conditions d'utilisation. Aucun
            consentement n'est demandé, car aucune donnée n'est utilisée en dehors du service.
          </p>
        </section>
        <section id="durees">
          <h2>Durées de conservation</h2>
          <div className="privacy__table">
            <table>
              <thead>
                <tr>
                  <th scope="col">Donnée</th>
                  <th scope="col">Durée</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Compte : e-mail, pseudo, empreinte du mot de passe, date d'acceptation</td>
                  <td>Jusqu'à la suppression du compte</td>
                </tr>
                <tr>
                  <td>Progression, tentatives et badges</td>
                  <td>Rendus anonymes à la suppression du compte</td>
                </tr>
                <tr>
                  <td>Événements de sécurité</td>
                  <td>6 mois</td>
                </tr>
                <tr>
                  <td>Session de connexion</td>
                  <td>7 jours au plus</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
        <section id="destinataires">
          <h2>Destinataires</h2>
          <p>
            L'équipe projet, et les hébergeurs techniques du site, de l'API et de la base de
            données, qui n'utilisent pas vos données pour leur propre compte.
          </p>
        </section>
        <section id="droits">
          <h2>Vos droits</h2>
          <ul>
            <li>
              <strong>Accès</strong> : votre profil et «&nbsp;Mon espace&nbsp;», ou sur demande par
              e-mail.
            </li>
            <li>
              <strong>Rectification</strong> : modifiez votre pseudo dans votre profil ; pour
              l'e-mail, écrivez-nous.
            </li>
            <li>
              <strong>Effacement</strong> : voir la rubrique suivante.
            </li>
            <li>
              <strong>Portabilité</strong> : sur demande par e-mail.
            </li>
          </ul>
        </section>
        <section id="suppression">
          <h2>Supprimer mon compte</h2>
          <p>
            Tant que le bouton «&nbsp;Supprimer mon compte&nbsp;» n'est pas disponible dans le
            profil, écrivez à <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> depuis
            l'adresse de votre compte, avec pour objet «&nbsp;Suppression de compte&nbsp;». Votre
            compte et vos données personnelles sont effacés ; votre progression et vos tentatives
            sont rendues anonymes. Nous répondons dans un délai d'un mois.
          </p>
        </section>
        <section id="reclamation">
          <h2>Réclamation</h2>
          <p>
            Si vous estimez que vos droits ne sont pas respectés, vous pouvez saisir la CNIL
            (cnil.fr).
          </p>
        </section>
        <section id="cookies">
          <h2>Cookies et traceurs</h2>
          <p>
            Aucun cookie, aucun traceur de mesure d'audience ni de publicité. Pour vous garder
            connecté, votre jeton de rafraîchissement est conservé dans le stockage local de votre
            navigateur ; il disparaît à la déconnexion.
          </p>
        </section>
        <section id="age">
          <h2>Âge minimum</h2>
          <p>Lootopia est réservé aux personnes de 15 ans ou plus.</p>
        </section>
      </DocLayout>
    </Page>
  )
}
