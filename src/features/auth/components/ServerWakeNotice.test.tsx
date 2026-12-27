import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ServerWakeNotice } from './ServerWakeNotice.tsx'

function deferredResponse() {
  let resolve!: (response: Response) => void
  const promise = new Promise<Response>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

describe('ServerWakeNotice', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('does not show the notice when the warm-up finishes before delayMs', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('{}', { status: 200 })),
    )

    render(<ServerWakeNotice isSubmitting={false} delayMs={2500} />)

    await act(async () => {
      await Promise.resolve()
      vi.advanceTimersByTime(3000)
    })

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('shows the notice when warm-up stays pending past delayMs and hides it once ready', async () => {
    const pending = deferredResponse()
    vi.stubGlobal('fetch', vi.fn().mockReturnValue(pending.promise))

    render(<ServerWakeNotice isSubmitting={false} delayMs={2500} />)

    expect(screen.queryByRole('status')).not.toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(2500)
    })

    expect(screen.getByRole('status')).toHaveTextContent(
      'Encendiendo el servidor',
    )

    await act(async () => {
      pending.resolve(new Response('{}', { status: 200 }))
      await pending.promise
    })

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('shows the notice when submitting takes longer than delayMs after warm-up completed', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('{}', { status: 200 })),
    )

    const { rerender } = render(
      <ServerWakeNotice isSubmitting={false} delayMs={2500} />,
    )

    await act(async () => {
      await Promise.resolve()
    })

    rerender(<ServerWakeNotice isSubmitting delayMs={2500} />)

    act(() => {
      vi.advanceTimersByTime(2500)
    })

    expect(screen.getByRole('status')).toHaveTextContent(
      'Encendiendo el servidor',
    )

    rerender(<ServerWakeNotice isSubmitting={false} delayMs={2500} />)

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('aborts the in-flight warm-up request on unmount', () => {
    let capturedSignal: AbortSignal | undefined
    const pending = deferredResponse()
    vi.stubGlobal(
      'fetch',
      vi.fn((_input: RequestInfo | URL, init?: RequestInit) => {
        capturedSignal = init?.signal ?? undefined
        return pending.promise
      }),
    )

    const { unmount } = render(
      <ServerWakeNotice isSubmitting={false} delayMs={2500} />,
    )

    expect(capturedSignal?.aborted).toBe(false)
    unmount()
    expect(capturedSignal?.aborted).toBe(true)
  })
})
