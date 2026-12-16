import type { OrganizerHunt } from '../../api/organizerHunts'
import { DATE_FORMAT, STATUS_PILLS } from '../../components/huntDisplay'
import { StatusPill } from '../../components/ui'

/** « 24 nov. 2026 à 10 h 12 », comme la maquette E-09. */
function formatDateTime(iso: string) {
  const date = new Date(iso)
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${DATE_FORMAT.format(date)} à ${date.getHours()} h ${minutes}`
}

/** Dernière action sur la chasse, selon son statut. */
function huntActivity(hunt: OrganizerHunt) {
  if (hunt.status === 'CLOTUREE' && hunt.closedAt) {
    return {
      label: 'Clôturée le',
      iso: hunt.closedAt,
      text: DATE_FORMAT.format(new Date(hunt.closedAt)),
    }
  }
  if (hunt.status === 'PUBLIEE' && hunt.publishedAt) {
    return {
      label: 'Publiée le',
      iso: hunt.publishedAt,
      text: DATE_FORMAT.format(new Date(hunt.publishedAt)),
    }
  }
  return { label: 'Enregistrée le', iso: hunt.updatedAt, text: formatDateTime(hunt.updatedAt) }
}

/** Ligne sous le titre : pastille de statut et dernière action sur la chasse. */
export function HuntActivity({ hunt }: { hunt: OrganizerHunt }) {
  const activity = huntActivity(hunt)
  return (
    <p className="hunt-editor__meta">
      <StatusPill status={STATUS_PILLS[hunt.status]} />
      <span className="text-sm text-muted">
        {activity.label} <time dateTime={activity.iso}>{activity.text}</time>
      </span>
    </p>
  )
}
