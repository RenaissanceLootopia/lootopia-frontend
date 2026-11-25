import CircleCheck from 'lucide-react/icons/circle-check'
import CircleX from 'lucide-react/icons/circle-x'
import ListChecks from 'lucide-react/icons/list-checks'
import { useRef, useState } from 'react'
import { Button, ButtonGroup } from '../Button/Button'
import { cx } from '../cx'
import { TextField } from '../Field/Field'
import './AnswerTester.css'

type Result = 'accepted' | 'rejected' | 'failed'

export interface AnswerTesterProps {
  /** Renvoie true si un joueur qui saisit cette réponse serait accepté. Rien n'est enregistré. */
  onTest: (answer: string) => boolean | Promise<boolean>
  label?: string
  help?: string
  acceptedMessage?: string
  rejectedMessage?: string
  id?: string
}

const MESSAGES: Record<Result, string> = {
  accepted:
    'Réponse acceptée : elle correspond à la réponse attendue, sans tenir compte des majuscules, des accents ni des espaces.',
  rejected: 'Réponse refusée : elle ne correspond pas à la réponse attendue.',
  failed: "Le test n'a pas abouti. Réessayez dans un instant.",
}

/** Zone en retrait de l'éditeur d'étape (E-09) : tester une réponse avant de publier. */
export function AnswerTester({
  onTest,
  label = 'Tester une réponse',
  help = "Rien n'est enregistré : vous voyez seulement si un joueur serait accepté.",
  acceptedMessage = MESSAGES.accepted,
  rejectedMessage = MESSAGES.rejected,
  id,
}: AnswerTesterProps) {
  const [answer, setAnswer] = useState('')
  const [result, setResult] = useState<Result | null>(null)
  const [busy, setBusy] = useState(false)
  // Numéro de la dernière demande : une réponse arrivée après une modification de la saisie
  // concerne un ancien texte et est ignorée.
  const requestRef = useRef(0)

  async function test() {
    const request = ++requestRef.current
    setBusy(true)
    let outcome: Result
    try {
      outcome = (await onTest(answer)) ? 'accepted' : 'rejected'
    } catch {
      outcome = 'failed'
    }
    if (request !== requestRef.current) return
    setResult(outcome)
    setBusy(false)
  }

  const message =
    result === 'accepted' ? acceptedMessage : result === 'rejected' ? rejectedMessage : null
  const ResultIcon = result === 'accepted' ? CircleCheck : CircleX

  return (
    <div className="answer-tester">
      <TextField
        id={id}
        label={label}
        help={help}
        value={answer}
        autoComplete="off"
        onChange={(event) => {
          requestRef.current += 1
          setAnswer(event.target.value)
          setResult(null)
          setBusy(false)
        }}
      />
      <ButtonGroup>
        <Button variant="secondary" icon={ListChecks} busy={busy} onClick={test}>
          Tester
        </Button>
      </ButtonGroup>
      <p
        className={cx(
          'answer-tester__result',
          result && `answer-tester__result--${result === 'accepted' ? 'accepted' : 'rejected'}`,
        )}
        role="status"
      >
        {result && (
          <>
            <ResultIcon size={20} aria-hidden="true" />
            <span>{message ?? MESSAGES.failed}</span>
          </>
        )}
      </p>
    </div>
  )
}
