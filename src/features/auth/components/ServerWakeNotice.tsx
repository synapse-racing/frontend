import { useEffect, useState } from 'react'
import { environment, resolveApiUrl } from '../../../shared/config/environment.ts'

interface ServerWakeNoticeProps {
  isSubmitting: boolean
  delayMs?: number
}

export function ServerWakeNotice({
  isSubmitting,
  delayMs = 2500,
}: ServerWakeNoticeProps) {
  const [waking, setWaking] = useState(false)
  const [slowSubmit, setSlowSubmit] = useState(false)

  useEffect(() => {
    let url: string
    try {
      url = resolveApiUrl(
        `${environment.apiUrl}/health/ready`,
        new URL(window.location.href),
      ).href
    } catch {
      return
    }

    const controller = new AbortController()
    let active = true
    const timer = window.setTimeout(() => {
      if (active) setWaking(true)
    }, delayMs)

    fetch(url, {
      method: 'GET',
      credentials: 'omit',
      cache: 'no-store',
      signal: controller.signal,
    })
      .catch(() => undefined)
      .finally(() => {
        window.clearTimeout(timer)
        if (active) setWaking(false)
      })

    return () => {
      active = false
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [delayMs])

  useEffect(() => {
    if (!isSubmitting) {
      setSlowSubmit(false)
      return
    }

    const timer = window.setTimeout(() => {
      setSlowSubmit(true)
    }, delayMs)

    return () => {
      window.clearTimeout(timer)
    }
  }, [isSubmitting, delayMs])

  if (!waking && !slowSubmit) return null

  return (
    <div className="server-wake-notice" role="status" aria-live="polite">
      <span className="server-wake-notice__dot" aria-hidden="true" />
      <div>
        <strong>Encendiendo el servidor…</strong>
        <p>
          Si estuvo inactivo, puede tardar entre 30 y 60 segundos en responder.
        </p>
      </div>
    </div>
  )
}
