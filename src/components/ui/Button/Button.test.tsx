import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Button, IconButton } from './Button'

describe('Button', () => {
  it("est désactivé et annonce l'envoi quand il est occupé", () => {
    const { rerender } = render(<Button busy={false}>Valider</Button>)
    expect(screen.getByRole('button', { name: 'Valider' })).toBeEnabled()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()

    rerender(<Button busy>Valider</Button>)
    const button = screen.getByRole('button', { name: 'Envoi…' })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByRole('status')).toHaveTextContent('Envoi…')
  })

  it('donne son nom accessible à un bouton icône', () => {
    render(<IconButton icon={() => null} label="Supprimer l'étape 2" />)
    expect(screen.getByRole('button', { name: "Supprimer l'étape 2" })).toBeVisible()
  })
})
