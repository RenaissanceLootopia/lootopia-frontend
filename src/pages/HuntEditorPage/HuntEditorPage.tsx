import { useQueryClient } from '@tanstack/react-query'
import Save from 'lucide-react/icons/save'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { useLocation, useNavigate, useParams } from 'react-router'
import { ApiError, getErrorMessage } from '../../api/errors'
import {
  createOrganizerHunt,
  organizerHuntQueryKey,
  organizerHuntsQueryKey,
  updateOrganizerHunt,
  type HuntRequest,
  type OrganizerHunt,
} from '../../api/organizerHunts'
import { HOME_PATHS, huntEditorPath } from '../../components/navigation'
import {
  Breadcrumb,
  Button,
  ButtonGroup,
  ButtonLink,
  Card,
  Message,
  Page,
  PageHeader,
  TextAreaField,
  TextField,
  TwoColumns,
  focusFirstInvalid,
} from '../../components/ui'
import { EditHunt } from './EditHunt'
import { HuntActivity } from './HuntActivity'
import { BeforePublishing } from './HuntAside'
import { HuntPublication } from './HuntPublication'
import { HuntSteps } from './HuntSteps'
import {
  DESCRIPTION_REQUIRED_MESSAGE,
  MAX_LENGTHS,
  isDescriptionConflict,
  mapApiFieldErrors,
  toRequest,
  toValues,
  validate,
  type FieldErrors,
  type FieldName,
  type FormValues,
  type ValidationRules,
} from './huntForm'
import { DESCRIPTION_FIELD_ID } from './publication'
import './HuntEditorPage.css'

const DASHBOARD_PATH = HOME_PATHS.ORGANISATEUR

interface LocationState {
  created?: boolean
}

/**
 * Version des informations affichées : elle change avec les informations et le statut, pas avec
 * updatedAt, que chaque écriture d'étape modifie aussi. Sinon une étape ajoutée effacerait la saisie
 * en cours dans le formulaire des informations.
 */
function huntVersion(hunt?: OrganizerHunt) {
  return hunt
    ? JSON.stringify([hunt.title, hunt.description, hunt.location, hunt.badgeLabel, hunt.status])
    : ''
}

/**
 * Formulaire des informations d'une chasse (EF-011 création, EF-012 modification).
 * Sans chasse, crée un brouillon puis ouvre son édition.
 */
function HuntEditor({ hunt }: { hunt?: OrganizerHunt }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const location = useLocation()
  const formRef = useRef<HTMLFormElement>(null)
  const statusRef = useRef<HTMLDivElement>(null)
  const [values, setValues] = useState<FormValues>(() => toValues(hunt))
  const [syncedVersion, setSyncedVersion] = useState(() => huntVersion(hunt))
  const [errors, setErrors] = useState<FieldErrors>({})
  const [globalError, setGlobalError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  // L'état de navigation n'est lu qu'à l'arrivée : il survivrait sinon à un rechargement.
  const [justCreated] = useState(
    () => !!hunt && (location.state as LocationState | null)?.created === true,
  )
  const [createdNotice, setCreatedNotice] = useState(justCreated)
  const createdHandled = useRef(false)

  // Chasse relue (après un 409, par exemple) : le formulaire montre ce que l'API a enregistré.
  if (huntVersion(hunt) !== syncedVersion) {
    setSyncedVersion(huntVersion(hunt))
    setValues(toValues(hunt))
  }

  const creating = !hunt
  const closed = hunt?.status === 'CLOTUREE'
  const published = hunt?.status === 'PUBLIEE'
  // RG-20 : le libellé du badge est figé dès la publication.
  const badgeLocked = published || closed
  const rules: ValidationRules = { badgeLocked, descriptionRequired: published }

  useEffect(() => {
    if (!justCreated || createdHandled.current) return
    createdHandled.current = true
    // Après la création, le bouton a disparu avec le formulaire de création : le focus va au message.
    statusRef.current?.focus()
    // Effacé de l'historique pour que le message ne revienne pas au rechargement.
    navigate(location.pathname, { replace: true, state: null })
  }, [justCreated, location.pathname, navigate])

  function update(name: FieldName, value: string) {
    const next = { ...values, [name]: value }
    setValues(next)
    setSaved(false)
    // Une erreur affichée suit la saisie et disparaît dès que la valeur convient.
    setErrors((previous) =>
      previous[name] ? { ...previous, [name]: validate(next, rules)[name] } : previous,
    )
  }

  /** Un 409 veut dire que la chasse a changé (publiée, clôturée) : on relit son état. */
  async function reloadAfterConflict(huntId: string, sent: HuntRequest) {
    const queryKey = organizerHuntQueryKey(huntId)
    await queryClient.invalidateQueries({ queryKey })
    const fresh = queryClient.getQueryData<OrganizerHunt>(queryKey)
    // RG-05 : comme pour une 400, l'erreur va aussi sous le champ à corriger.
    if (fresh && isDescriptionConflict(fresh, sent)) {
      flushSync(() => setErrors({ description: DESCRIPTION_REQUIRED_MESSAGE }))
      focusFirstInvalid(formRef.current)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || closed) return
    setCreatedNotice(false)
    const localErrors = validate(values, rules)
    if (Object.keys(localErrors).length > 0) {
      flushSync(() => {
        setErrors(localErrors)
        setGlobalError(null)
        setSaved(false)
      })
      focusFirstInvalid(formRef.current)
      return
    }

    setErrors({})
    setGlobalError(null)
    setSaved(false)
    setBusy(true)
    const body = toRequest(values, hunt)
    try {
      if (!hunt) {
        const created = await createOrganizerHunt(body)
        queryClient.setQueryData(organizerHuntQueryKey(created.id), created)
        void queryClient.invalidateQueries({ queryKey: organizerHuntsQueryKey, exact: true })
        // L'Organisateur reste sur sa chasse pour ajouter les étapes ; « Retour » ne rouvre pas la création.
        navigate(huntEditorPath(created.id), { replace: true, state: { created: true } })
        return
      }
      const updated = await updateOrganizerHunt(hunt.id, body)
      queryClient.setQueryData(organizerHuntQueryKey(hunt.id), updated)
      void queryClient.invalidateQueries({ queryKey: organizerHuntsQueryKey, exact: true })
      flushSync(() => {
        // On affiche ce que l'API a enregistré (textes nettoyés), pas la saisie.
        setValues(toValues(updated))
        setSyncedVersion(huntVersion(updated))
        setSaved(true)
        setBusy(false)
      })
    } catch (error) {
      const fieldErrors = mapApiFieldErrors(error)
      flushSync(() => {
        setErrors(fieldErrors)
        setGlobalError(getErrorMessage(error))
        setBusy(false)
      })
      if (Object.keys(fieldErrors).length > 0) focusFirstInvalid(formRef.current)
      if (hunt && error instanceof ApiError && error.status === 409) {
        await reloadAfterConflict(hunt.id, body)
      }
    }
  }

  const showStatus = createdNotice || saved || !!globalError || closed

  return (
    <Page className="hunt-editor">
      <PageHeader
        before={
          <Breadcrumb
            items={[
              { label: 'Mes chasses', to: DASHBOARD_PATH },
              { label: hunt ? hunt.title : 'Nouvelle chasse' },
            ]}
          />
        }
        title={hunt ? hunt.title : 'Créer une chasse'}
        intro={
          creating &&
          'La chasse est enregistrée en brouillon. Vous ajouterez les étapes juste après, puis vous pourrez la publier.'
        }
      />
      {hunt && <HuntActivity hunt={hunt} />}
      {showStatus && (
        <div ref={statusRef} className="hunt-editor__status stack" tabIndex={-1}>
          {globalError && <Message tone="error" title={globalError} />}
          {createdNotice && (
            <Message tone="success" title="Chasse créée en brouillon">
              Vous pouvez maintenant lui ajouter des étapes.
            </Message>
          )}
          {saved && <Message tone="success" title="Informations enregistrées" />}
          {closed && (
            <Message tone="info" title="Cette chasse est clôturée">
              Ses informations ne sont plus modifiables.
            </Message>
          )}
        </div>
      )}
      <TwoColumns aside={hunt ? <HuntPublication hunt={hunt} /> : <BeforePublishing />}>
        <Card as="section" aria-labelledby="hunt-info-title">
          <h2 id="hunt-info-title">Informations</h2>
          <form
            ref={formRef}
            className="hunt-editor__fields"
            noValidate
            aria-labelledby="hunt-info-title"
            onSubmit={handleSubmit}
          >
            <TextField
              className="hunt-editor__wide"
              label="Titre"
              name="title"
              autoComplete="off"
              requirement={closed ? undefined : 'required'}
              readOnly={closed}
              maxChars={closed ? undefined : MAX_LENGTHS.title}
              value={values.title}
              onChange={(event) => update('title', event.target.value)}
              error={errors.title}
            />
            <TextAreaField
              // Cible du lien « une description » de la zone Publication.
              id={DESCRIPTION_FIELD_ID}
              className="hunt-editor__wide"
              label="Description"
              name="description"
              help={closed ? undefined : 'Nécessaire pour publier.'}
              readOnly={closed}
              maxChars={closed ? undefined : MAX_LENGTHS.description}
              value={values.description}
              onChange={(event) => update('description', event.target.value)}
              error={errors.description}
            />
            <TextField
              label="Lieu"
              name="location"
              autoComplete="off"
              requirement={closed ? undefined : 'optional'}
              readOnly={closed}
              maxChars={closed ? undefined : MAX_LENGTHS.location}
              value={values.location}
              onChange={(event) => update('location', event.target.value)}
              error={errors.location}
            />
            <TextField
              label="Libellé du badge"
              name="badgeLabel"
              autoComplete="off"
              requirement={badgeLocked ? undefined : 'required'}
              // RG-20 : figé après la publication, en lecture seule avec le cadenas de la charte.
              readOnly={badgeLocked}
              help={
                badgeLocked
                  ? 'Le badge ne peut plus être modifié après la publication.'
                  : 'Ne pourra plus être modifié après la publication.'
              }
              maxChars={badgeLocked ? undefined : MAX_LENGTHS.badgeLabel}
              value={values.badgeLabel}
              onChange={(event) => update('badgeLabel', event.target.value)}
              error={errors.badgeLabel}
            />
            {!closed && (
              <ButtonGroup stack className="hunt-editor__wide">
                {creating ? (
                  <>
                    <Button type="submit" icon={Save} busy={busy}>
                      Créer le brouillon
                    </Button>
                    <ButtonLink to={DASHBOARD_PATH} variant="quiet">
                      Annuler
                    </ButtonLink>
                  </>
                ) : (
                  // Secondaire : l'action principale de l'écran est la publication.
                  <Button type="submit" variant="secondary" icon={Save} busy={busy}>
                    Enregistrer les informations
                  </Button>
                )}
              </ButtonGroup>
            )}
          </form>
        </Card>
        {hunt && <HuntSteps hunt={hunt} />}
      </TwoColumns>
    </Page>
  )
}

/**
 * E-09 : création et édition d'une chasse, informations (EF-011, EF-012), étapes (EF-013, EF-014)
 * et publication (EF-016).
 */
export function HuntEditorPage() {
  const { huntId } = useParams()
  // La clé repart d'un formulaire neuf quand on passe d'une chasse à une autre.
  return huntId ? (
    <EditHunt key={huntId} huntId={huntId}>
      {(hunt) => <HuntEditor hunt={hunt} />}
    </EditHunt>
  ) : (
    <HuntEditor key="new" />
  )
}
