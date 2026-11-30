import { redis } from './_lib/redis.js'
import { getCookie, verify } from './_lib/session.js'

const RETENTION_DAYS = 90
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|preview|headless|lighthouse|curl|wget|python-requests/i
const enc = new TextEncoder()
const done = () => new Response(null, { status: 204 })

function parseUA(ua: string) {
  const device = /ipad|tablet/i.test(ua) ? 'tablet' : /mobi|iphone|android/i.test(ua) ? 'mobile' : 'desktop'
  const os = /windows/i.test(ua) ? 'Windows' : /iphone|ipad/i.test(ua) ? 'iOS' : /android/i.test(ua) ? 'Android' : /mac os/i.test(ua) ? 'macOS' : /linux/i.test(ua) ? 'Linux' : 'Other'
  const browser = /edg\//i.test(ua) ? 'Edge' : /opr\/|opera/i.test(ua) ? 'Opera' : /chrome|crios/i.test(ua) ? 'Chrome' : /firefox|fxios/i.test(ua) ? 'Firefox' : /safari/i.test(ua) ? 'Safari' : 'Other'
  return { device, os, browser }
}

/**
 * Samsung model codes -> marketing names. Keys exclude the trailing region/carrier
 * letter (SM-S918B, SM-S918U and SM-S918U1 are all the same phone), so they match
 * every regional variant. Unknown codes are kept as reported.
 */
const SAMSUNG_MODELS: Record<string, string> = {
  'SM-S938': 'Galaxy S25 Ultra',
  'SM-S936': 'Galaxy S25+',
  'SM-S931': 'Galaxy S25',
  'SM-S928': 'Galaxy S24 Ultra',
  'SM-S926': 'Galaxy S24+',
  'SM-S921': 'Galaxy S24',
  'SM-S918': 'Galaxy S23 Ultra',
  'SM-S916': 'Galaxy S23+',
  'SM-S911': 'Galaxy S23',
  'SM-S908': 'Galaxy S22 Ultra',
  'SM-S906': 'Galaxy S22+',
  'SM-S901': 'Galaxy S22',
  'SM-G998': 'Galaxy S21 Ultra',
  'SM-G996': 'Galaxy S21+',
  'SM-G991': 'Galaxy S21',
  'SM-A546': 'Galaxy A54',
  'SM-A346': 'Galaxy A34',
  'SM-A256': 'Galaxy A25',
  'SM-A155': 'Galaxy A15',
  'SM-F946': 'Galaxy Z Fold5',
  'SM-F731': 'Galaxy Z Flip5',
}

function androidName(model: string): string {
  const m = model.toUpperCase()
  const base = /^(SM-[A-Z]\d{3,4})[A-Z]\d?$/.exec(m)?.[1]
  return (base && SAMSUNG_MODELS[base]) || model
}

/** iOS never reveals the model, so this maps screen size to the models that share it. */
const IOS_SCREENS: Record<string, string> = {
  '320x568@2': 'iPhone SE (1st gen) / 5s',
  '375x667@2': 'iPhone 6 / 7 / 8 / SE (2nd-3rd gen)',
  '414x736@3': 'iPhone 6 / 7 / 8 Plus',
  '375x812@3': 'iPhone X / XS / 11 Pro / 12 mini / 13 mini',
  '414x896@2': 'iPhone XR / 11',
  '414x896@3': 'iPhone XS Max / 11 Pro Max',
  '390x844@3': 'iPhone 12 / 13 / 14',
  '428x926@3': 'iPhone 12 / 13 / 14 Plus & Pro Max',
  '393x852@3': 'iPhone 14 Pro / 15 / 15 Pro / 16',
  '430x932@3': 'iPhone 14 Pro Max / 15 Plus / 15 Pro Max / 16 Plus',
  '402x874@3': 'iPhone 16 Pro / 17 / 17 Pro',
  '440x956@3': 'iPhone 16 Pro Max / 17 Pro Max',
  '744x1133@2': 'iPad mini (6th gen+)',
  '768x1024@2': 'iPad / iPad mini (up to 5th gen)',
  '810x1080@2': 'iPad (9th-10th gen)',
  '820x1180@2': 'iPad Air / iPad (10th gen)',
  '834x1112@2': 'iPad Pro 10.5" / iPad Air (3rd gen)',
  '834x1194@2': 'iPad Pro 11"',
  '834x1210@2': 'iPad Pro 11" (M4)',
  '1024x1366@2': 'iPad Pro 12.9" / iPad Air 13"',
  '1032x1376@2': 'iPad Pro 13" (M4)',
}

function deviceModel(os: string, model: unknown, screen: unknown): string {
  if (os === 'Android' && typeof model === 'string') {
    const m = model.trim().slice(0, 40)
    if (!/^[\w .+\-]+$/.test(m)) return ''
    return androidName(m)
  }
  if (os === 'iOS' && typeof screen === 'string' && /^\d{3,4}x\d{3,4}@\d(\.\d+)?$/.test(screen)) {
    return IOS_SCREENS[screen] ?? 'iPhone / iPad'
  }
  return ''
}

/** One-way, daily-rotating visitor id. The raw IP is never stored. */
async function scramble(ip: string, ua: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(process.env.SESSION_SECRET ?? ''), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const day = new Date().toISOString().slice(0, 10)
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(`${day}|${ip}|${ua}`))
  return Buffer.from(new Uint8Array(sig)).toString('hex').slice(0, 12)
}

const safeDecode = (s: string | null) => {
  try {
    return s ? decodeURIComponent(s).slice(0, 60) : ''
  } catch {
    return ''
  }
}

const hostOf = (ref: unknown) => {
  try {
    return typeof ref === 'string' && ref ? new URL(ref).hostname.slice(0, 80) : ''
  } catch {
    return ''
  }
}

export async function POST(req: Request) {
  try {
    const ua = req.headers.get('user-agent') ?? ''
    if (!ua || BOT.test(ua)) return done()
    if (await verify(getCookie(req, 'admin'))) return done() // don't count my own visits

    const body = (await req.json()) as { path?: string; ref?: string; src?: string; model?: string; screen?: string }
    const path = String(body.path ?? '')
    if (!/^\/[A-Za-z0-9/_\-.]{0,200}$/.test(path) || path.startsWith('/khalid') || path.startsWith('/api')) return done()

    const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown'
    const v = await scramble(ip, ua)

    // Same visitor + same page within 30 minutes counts once (stops refresh spam, saves quota)
    const fresh = await redis<string | null>('SET', `seen:${v}:${path}`, '1', 'NX', 'EX', 1800)
    if (fresh !== 'OK') return done()

    const ownHost = new URL(req.url).hostname
    const ref = hostOf(body.ref)
    const src = typeof body.src === 'string' && /^[a-z0-9_-]{1,30}$/i.test(body.src) ? body.src.toLowerCase() : ''
    const t = Date.now()
    const parsed = parseUA(ua)
    const entry = {
      t,
      p: path,
      v,
      c: req.headers.get('x-vercel-ip-country') ?? '',
      rg: req.headers.get('x-vercel-ip-country-region') ?? '',
      ci: safeDecode(req.headers.get('x-vercel-ip-city')),
      ...parsed,
      dm: deviceModel(parsed.os, body.model, body.screen),
      ref: ref === ownHost ? '' : ref,
      src,
    }
    await redis('ZADD', 'visits', t, JSON.stringify(entry))
    // Auto-delete old entries (run on ~5% of visits to save commands)
    if (Math.random() < 0.05) await redis('ZREMRANGEBYSCORE', 'visits', '-inf', t - RETENTION_DAYS * 86_400_000)
  } catch {
    /* logging must never break the site */
  }
  return done()
}
