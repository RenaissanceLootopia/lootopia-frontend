import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { Button } from '../Button/Button'
import { Modal } from './Modal'

function CloseHuntExample() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Clôturer</Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Clôturer la chasse ?"
        actions={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button variant="danger">Clôturer la chasse</Button>
          </>
        }
      >
        <p>Cette action est définitive.</p>
      </Modal>
    </>
  )
}

describe('Modal', () => {
  it('place le focus sur Annuler et le garde dans la fenêtre', async () => {
    const user = userEvent.setup()
    render(<CloseHuntExample />)
    await user.click(screen.getByRole('button', { name: 'Clôturer' }))

    const dialog = screen.getByRole('dialog', { name: 'Clôturer la chasse ?' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    const cancel = screen.getByRole('button', { name: 'Annuler' })
    const confirm = screen.getByRole('button', { name: 'Clôturer la chasse' })
    expect(cancel).toHaveFocus()

    await user.tab()
    expect(confirm).toHaveFocus()
    await user.tab()
    expect(cancel).toHaveFocus()
    await user.tab({ shift: true })
    expect(confirm).toHaveFocus()
  })

  it("rend le reste de la page inerte, se ferme avec Échap et rend le focus à l'ouvreur", async () => {
    const user = userEvent.setup()
    const { container } = render(<CloseHuntExample />)
    const opener = screen.getByRole('button', { name: 'Clôturer' })
    await user.click(opener)
    expect(container).toHaveAttribute('inert')

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(container).not.toHaveAttribute('inert')
    expect(opener).toHaveFocus()
  })

  it("rend le focus au contenu principal quand l'ouvreur a disparu", async () => {
    function DeleteStep() {
      const [open, setOpen] = useState(false)
      const [deleted, setDeleted] = useState(false)
      return (
        <main id="contenu">
          {!deleted && <Button onClick={() => setOpen(true)}>Supprimer l'étape 2</Button>}
          <Modal
            open={open}
            onClose={() => setOpen(false)}
            title="Supprimer l'étape 2 ?"
            actions={
              <Button
                variant="danger"
                onClick={() => {
                  setDeleted(true)
                  setOpen(false)
                }}
              >
                Supprimer
              </Button>
            }
          />
        </main>
      )
    }
    const user = userEvent.setup()
    render(<DeleteStep />)
    await user.click(screen.getByRole('button', { name: "Supprimer l'étape 2" }))
    await user.click(screen.getByRole('button', { name: 'Supprimer' }))
    expect(screen.getByRole('main')).toHaveFocus()
  })
})
