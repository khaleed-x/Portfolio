import { redis } from './_lib/redis.js'
import { json, requireAdmin } from './_lib/session.js'

interface Visit {
  t: number
  p: string
  v: string
  c: string
  ci: string
  device: string
  dm?: string
  os: string
  browser: string
  ref: string
  src: string
}

const DAY = 86_400_000
const tally = (items: string[], limit = 8): [string, number][] => {
  const map = new Map<string, number>()
  for (const i of items) if (i) map.set(i, (map.get(i) ?? 0) + 1)
  return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit)
}

export async function GET(req: Request) {
  if (!(await requireAdmin(req))) return json({ error: 'Unauthorised' }, 401)
  const params = new URL(req.url).searchParams
  const days = Math.min(90, Math.max(1, Number(params.get('days')) || 30))
  // getTimezoneOffset is UTC minus local time; shift timestamps to the admin's
  // local calendar before finding midnight and formatting daily buckets.
  const offset = Math.min(840, Math.max(-840, Number(params.get('offset')) || 0))
  try {
    const now = Date.now()
    const localNow = new Date(now - offset * 60_000)
    localNow.setUTCHours(0, 0, 0, 0)
    const todayStart = localNow.getTime() + offset * 60_000
    const since = todayStart - (days - 1) * DAY
    const previousSince = since - days * DAY
    const raw = await redis<string[]>('ZRANGEBYSCORE', 'visits', since, now, 'LIMIT', 0, 5000)
    const visits = raw.map((s) => JSON.parse(s) as Visit)
    const prevRaw = await redis<string[]>('ZRANGEBYSCORE', 'visits', previousSince, `(${since}`, 'LIMIT', 0, 5000)
    const prevVisits = prevRaw.map((s) => JSON.parse(s) as Visit)

    const perDay = new Map<string, number>()
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(todayStart - i * DAY - offset * 60_000).toISOString().slice(0, 10)
      perDay.set(date, 0)
    }
    for (const v of visits) {
      const date = new Date(v.t - offset * 60_000).toISOString().slice(0, 10)
      if (perDay.has(date)) perDay.set(date, (perDay.get(date) ?? 0) + 1)
    }

    return json({
      days,
      total: visits.length,
      unique: new Set(visits.map((v) => v.v)).size,
      truncated: raw.length >= 5000,
      prev: { total: prevVisits.length, unique: new Set(prevVisits.map((v) => v.v)).size },
      pages: tally(visits.map((v) => v.p)),
      countries: tally(visits.map((v) => v.c)),
      sources: tally(visits.map((v) => v.src || v.ref || 'direct')),
      devices: tally(visits.map((v) => v.device)),
      models: tally(visits.map((v) => v.dm ?? '')),
      browsers: tally(visits.map((v) => v.browser)),
      daily: [...perDay.entries()].map(([d, n]) => ({ d, n })),
      recent: visits.slice(-50).reverse(),
    })
  } catch (e) {
    return json({ error: (e as Error).message }, 500)
  }
}
