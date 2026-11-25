import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Countdown } from './Countdown'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

// L'unité suit une espace insécable, d'où \s dans les expressions.
describe('Countdown', () => {
  it("décompte à l'écran mais n'annonce que le début et la fin", () => {
    const onEnd = vi.fn()
    render(<Countdown until={Date.now() + 3000} onEnd={onEnd} />)
    const status = screen.getByRole('status')
    expect(status).toHaveTextContent(/^Vous pourrez répondre à nouveau dans 3\ssecondes\.$/)

    act(() => vi.advanceTimersByTime(1000))
    expect(screen.getByText(/dans 2\ssecondes/)).toBeVisible()
    expect(status).toHaveTextContent(/dans 3\ssecondes/)

    act(() => vi.advanceTimersByTime(2000))
    expect(status).toHaveTextContent('Vous pouvez répondre à nouveau.')
    expect(onEnd).toHaveBeenCalledOnce()
  })

  it('repart du bon nombre quand un nouveau blocage arrive après la fin, sans remontage', () => {
    const { container, rerender } = render(<Countdown until={Date.now() + 2000} />)
    const shown = () => container.querySelector('.countdown > span[aria-hidden="true"]')
    act(() => vi.advanceTimersByTime(2000))
    expect(screen.getByRole('status')).toHaveTextContent('Vous pouvez répondre à nouveau.')

    // L'horloge est arrêtée depuis la fin ; une minute passe avant le blocage suivant.
    act(() => vi.advanceTimersByTime(60_000))
    rerender(<Countdown until={Date.now() + 30_000} />)
    expect(shown()).toHaveTextContent(/dans 30\ssecondes/)
    expect(screen.getByRole('status')).toHaveTextContent(/dans 30\ssecondes/)

    act(() => vi.advanceTimersByTime(1000))
    expect(shown()).toHaveTextContent(/dans 29\ssecondes/)
    expect(screen.getByRole('status')).toHaveTextContent(/dans 30\ssecondes/)
  })
})
