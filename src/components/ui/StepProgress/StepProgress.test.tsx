import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StepProgress } from './StepProgress'

describe('StepProgress', () => {
  it("annonce l'étape en cours", () => {
    render(<StepProgress total={5} completed={2} />)
    const bar = screen.getByRole('progressbar', { name: 'Étape 3 sur 5' })
    expect(bar).toHaveAttribute('aria-valuenow', '3')
  })

  it('ne rend rien pour une chasse sans étape', () => {
    const { container } = render(<StepProgress total={0} completed={0} />)
    expect(container).toBeEmptyDOMElement()
  })
})
