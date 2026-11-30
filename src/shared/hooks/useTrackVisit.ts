import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

let firstView = true

interface UAData {
  getHighEntropyValues?: (hints: string[]) => Promise<{ model?: string }>
}

/**
 * Best-effort device hint. Chromium on Android exposes the model via Client Hints;
 * iOS exposes nothing, so we send the screen size and let the server map it to a model group.
 */
async function deviceHint(): Promise<{ model?: string; screen?: string }> {
  try {
    const uad = (navigator as Navigator & { userAgentData?: UAData }).userAgentData
    const high = await uad?.getHighEntropyValues?.(['model'])
    if (high?.model) return { model: high.model }
  } catch {
    /* unsupported or blocked */
  }
  if (/iphone|ipad/i.test(navigator.userAgent)) {
    const w = Math.min(screen.width, screen.height)
    const h = Math.max(screen.width, screen.height)
    return { screen: `${w}x${h}@${window.devicePixelRatio}` }
  }
  return {}
}

/** Sends one anonymous page-view per route change to /api/track. Respects Do Not Track. */
export function useTrackVisit() {
  const { pathname } = useLocation()

  useEffect(() => {
    if (import.meta.env.DEV || pathname.startsWith('/khalid') || navigator.doNotTrack === '1') return
    const src = new URLSearchParams(window.location.search).get('utm_source') ?? ''
    const ref = firstView ? document.referrer : ''
    firstView = false
    let cancelled = false
    void deviceHint().then((hint) => {
      if (cancelled) return
      const payload = JSON.stringify({ path: pathname, ref, src, ...hint })
      const sent = navigator.sendBeacon?.('/api/track', new Blob([payload], { type: 'application/json' }))
      if (!sent) {
        void fetch('/api/track', { method: 'POST', body: payload, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(() => {})
      }
    })
    return () => {
      cancelled = true
    }
  }, [pathname])
}
