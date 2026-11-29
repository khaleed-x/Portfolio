import { randomUUID } from 'node:crypto'
import { commitFiles, readFile, type CommitFile } from './_lib/github.js'
import { json, requireAdmin } from './_lib/session.js'

type Group = 'work' | 'tailoring' | 'personal'
interface Item {
  id: string
  src: string
  alt: string
  caption: string
  group: Group
  uploadedAt: string
}
const DATA = 'src/content/gallery.json'
const GROUPS = new Set<Group>(['work', 'tailoring', 'personal'])

async function readItems(): Promise<Item[]> {
  const raw = await readFile(DATA)
  if (!raw) throw new Error('Gallery content is missing')
  return JSON.parse(raw) as Item[]
}

export async function GET(req: Request) {
  if (!(await requireAdmin(req))) return json({ error: 'Unauthorised' }, 401)
  try {
    const items = (await readItems()).sort((a, b) => Date.parse(b.uploadedAt) - Date.parse(a.uploadedAt))
    return json({ items })
  } catch (error) {
    return json({ error: (error as Error).message }, 502)
  }
}

export async function POST(req: Request) {
  if (!(await requireAdmin(req))) return json({ error: 'Unauthorised' }, 401)
  let body: { alt?: string; caption?: string; group?: Group; base64?: string; filename?: string }
  try {
    body = await req.json() as typeof body
  } catch {
    return json({ error: 'Invalid request' }, 400)
  }

  const alt = body.alt?.trim() ?? ''
  const caption = body.caption?.trim() ?? ''
  const group = body.group
  const base64 = body.base64 ?? ''
  if (!alt || alt.length > 240) return json({ error: 'Add image alt text (up to 240 characters).' }, 400)
  if (!caption || caption.length > 180) return json({ error: 'Add a caption (up to 180 characters).' }, 400)
  if (!group || !GROUPS.has(group)) return json({ error: 'Choose a valid category.' }, 400)
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64) || base64.length < 100 || base64.length > 1_000_000) {
    return json({ error: 'Image is invalid or too large. Choose a smaller image.' }, 400)
  }

  const bytes = Buffer.from(base64, 'base64')
  if (bytes.subarray(0, 3).toString('hex') !== 'ffd8ff') return json({ error: 'Please upload a JPEG image.' }, 400)

  try {
    const items = await readItems()
    const id = randomUUID()
    const src = `/gallery/${id}.jpg`
    const item: Item = { id, src, alt, caption, group, uploadedAt: new Date().toISOString() }
    const next = [item, ...items]
    const files: CommitFile[] = [
      { path: `public${src}`, content: base64, encoding: 'base64' },
      { path: DATA, content: JSON.stringify(next, null, 2) + '\n', encoding: 'utf-8' },
    ]
    const sha = await commitFiles(files, `Add gallery image: ${caption.slice(0, 60)}`)
    return json({ sha, item })
  } catch (error) {
    return json({ error: (error as Error).message }, 502)
  }
}
