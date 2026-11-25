import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { describe, expect, it } from 'vitest'
import { Button } from '../Button/Button'
import { ChoiceCards } from '../ChoiceCards/ChoiceCards'
import { TextField } from './Field'
import { focusFirstInvalid } from './focusFirstInvalid'

const ROLES = [
  { value: 'player', title: 'Participer à des chasses' },
  { value: 'organizer', title: 'Créer et publier des chasses' },
]

function SignUpForm({ emailValid }: { emailValid: boolean }) {
  const formRef = useRef<HTMLFormElement>(null)
  const [submitted, setSubmitted] = useState(false)
  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    flushSync(() => setSubmitted(true))
    focusFirstInvalid(formRef.current)
  }
  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit}>
      <TextField label="Pseudo" defaultValue="camille" />
      <TextField
        label="Adresse e-mail"
        error={submitted && !emailValid ? 'Saisissez une adresse e-mail valide' : undefined}
      />
      <ChoiceCards
        legend="Je souhaite"
        name="role"
        options={ROLES}
        error={submitted ? 'Choisissez un rôle.' : undefined}
      />
      <Button type="submit">Créer mon compte</Button>
    </form>
  )
}

describe('focusFirstInvalid', () => {
  it('place le focus sur le premier champ en erreur après la soumission', async () => {
    render(<SignUpForm emailValid={false} />)
    await userEvent.click(screen.getByRole('button', { name: 'Créer mon compte' }))
    const email = screen.getByRole('textbox', { name: 'Adresse e-mail' })
    expect(email).toHaveFocus()
    expect(email).toHaveAccessibleDescription('Saisissez une adresse e-mail valide')
  })

  it("va sur la première option d'un groupe en erreur", async () => {
    render(<SignUpForm emailValid />)
    await userEvent.click(screen.getByRole('button', { name: 'Créer mon compte' }))
    expect(screen.getByRole('radio', { name: 'Participer à des chasses' })).toHaveFocus()
  })

  it('ne fait rien sans champ en erreur', () => {
    render(<TextField label="Pseudo" />)
    expect(focusFirstInvalid(document.body)).toBe(false)
    expect(focusFirstInvalid(null)).toBe(false)
  })
})
