import Check from 'lucide-react/icons/check'
import { Card } from '../../components/ui'

/** Rappel des conditions de publication pendant la création (maquette E-09, état creation). */
export function BeforePublishing() {
  return (
    <Card as="section" aria-labelledby="hunt-checklist-title">
      <h2 id="hunt-checklist-title">Avant de publier</h2>
      <ul className="hunt-editor__checklist">
        {[
          'Un titre et une description',
          'Au moins 2 étapes complètes, 20 au plus',
          "La dernière étape est l'objectif final",
        ].map((item) => (
          <li key={item}>
            <Check size={20} aria-hidden="true" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
