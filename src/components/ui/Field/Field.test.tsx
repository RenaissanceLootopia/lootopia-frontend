import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Checkbox } from '../Checkbox/Checkbox'
import { PasswordField, TextAreaField, TextField } from './Field'

describe('TextField', () => {
  it("relie l'aide et l'erreur au champ et le marque invalide", () => {
    render(
      <TextField
        label="Adresse e-mail"
        type="email"
        help="Celle de votre compte."
        error="Saisissez une adresse e-mail valide, par exemple nom@exemple.fr"
      />,
    )
    const input = screen.getByRole('textbox', { name: 'Adresse e-mail' })
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription(
      'Celle de votre compte. Saisissez une adresse e-mail valide, par exemple nom@exemple.fr',
    )
  })

  it("n'est pas marqué invalide sans erreur et annonce la mention obligatoire", () => {
    render(<TextField label="Pseudo" requirement="required" />)
    const input = screen.getByRole('textbox', { name: 'Pseudo (obligatoire)' })
    expect(input).not.toHaveAttribute('aria-invalid')
    expect(input).toHaveAttribute('aria-required', 'true')
    expect(input).not.toHaveAttribute('aria-describedby')
  })

  it('signale la lecture seule dans son aide', () => {
    render(<TextField label="Libellé du badge" defaultValue="Gardien" readOnly />)
    expect(screen.getByRole('textbox', { name: 'Libellé du badge' })).toHaveAccessibleDescription(
      'Lecture seule.',
    )
  })

  it('compte les caractères et signale le dépassement sans bloquer la saisie', async () => {
    render(<TextAreaField label="Indice" maxChars={5} />)
    const area = screen.getByRole('textbox', { name: 'Indice' })
    await userEvent.type(area, 'abc')
    expect(area).toHaveAccessibleDescription('3 / 5 caractères')
    await userEvent.type(area, 'def')
    expect(area).toHaveValue('abcdef')
    expect(area).toHaveAccessibleDescription('6 / 5 caractères, limite dépassée')
  })
})

describe('PasswordField', () => {
  it('affiche et masque le mot de passe avec un bouton à bascule', async () => {
    render(<PasswordField label="Mot de passe" error="Saisissez votre mot de passe" />)
    const input = screen.getByLabelText('Mot de passe')
    const toggle = screen.getByRole('button', { name: 'Afficher le mot de passe' })
    expect(input).toHaveAttribute('type', 'password')
    expect(input).toHaveAccessibleDescription('Saisissez votre mot de passe')
    expect(toggle).toHaveAttribute('aria-pressed', 'false')

    await userEvent.click(toggle)
    expect(input).toHaveAttribute('type', 'text')
    expect(toggle).toHaveAttribute('aria-pressed', 'true')

    await userEvent.click(toggle)
    expect(input).toHaveAttribute('type', 'password')
  })
})

describe('Checkbox', () => {
  it('se coche par son libellé et relie son erreur', async () => {
    render(<Checkbox label="J'ai 15 ans ou plus" error="Cochez cette case." />)
    const box = screen.getByRole('checkbox', { name: "J'ai 15 ans ou plus" })
    expect(box).toHaveAccessibleDescription('Cochez cette case.')
    await userEvent.click(screen.getByText("J'ai 15 ans ou plus"))
    expect(box).toBeChecked()
  })
})
