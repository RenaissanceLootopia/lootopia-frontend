import { fireEvent, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useAfterClick } from './useAfterClick'

const nextTask = () => new Promise((resolve) => setTimeout(resolve))

describe('useAfterClick', () => {
  it("attend le relâchement du pointeur avant d'exécuter l'action", async () => {
    const { result } = renderHook(() => useAfterClick())
    const action = vi.fn()

    fireEvent.pointerDown(document.body)
    result.current(action)
    await nextTask()
    expect(action).not.toHaveBeenCalled()

    fireEvent.pointerUp(document.body)
    expect(action).not.toHaveBeenCalled()
    await waitFor(() => expect(action).toHaveBeenCalledOnce())
  })

  it("exécute l'action à la tâche suivante sans pointeur appuyé (clavier, doigt)", async () => {
    const { result } = renderHook(() => useAfterClick())
    const action = vi.fn()

    result.current(action)
    expect(action).not.toHaveBeenCalled()
    await waitFor(() => expect(action).toHaveBeenCalledOnce())
  })
})
