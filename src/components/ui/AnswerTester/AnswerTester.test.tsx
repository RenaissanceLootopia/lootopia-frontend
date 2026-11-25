import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { act } from 'react'
import { describe, expect, it } from 'vitest'
import { AnswerTester } from './AnswerTester'

describe('AnswerTester', () => {
  it('annonce le résultat du test', async () => {
    render(<AnswerTester onTest={(answer) => answer === 'halle 1854'} />)
    await userEvent.type(screen.getByRole('textbox', { name: 'Tester une réponse' }), 'halle 1854')
    await userEvent.click(screen.getByRole('button', { name: 'Tester' }))
    const result = screen.getByText(/Réponse acceptée/)
    expect(result.closest('[role="status"]')).toBeInTheDocument()
  })

  it('ignore une réponse arrivée après une modification de la saisie', async () => {
    let resolve: (accepted: boolean) => void = () => {}
    const onTest = () => new Promise<boolean>((done) => (resolve = done))
    render(<AnswerTester onTest={onTest} />)
    const input = screen.getByRole('textbox', { name: 'Tester une réponse' })
    await userEvent.type(input, 'halle 1854')
    await userEvent.click(screen.getByRole('button', { name: 'Tester' }))
    await userEvent.type(input, '5')

    await act(async () => resolve(true))
    expect(screen.queryByText(/Réponse acceptée/)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tester' })).toBeEnabled()
  })
})
