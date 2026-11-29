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
const readItems = async (): Promise<Item[]> => {
  const raw = await readFile(DATA)
  if (!raw) throw new Error('Gallery content is missing')
  return JSON.parse(raw) as Item[]
}
const saveItems = (items: Item[], message: string) =>
  commitFiles([{ path: DATA, content: JSON.stringify(items, null, 2) + '\n', encoding: 'utf-8' }], message)

export async function GET(req: Request) {
  if (!(await requireAdmin(req))) return json({ error: 'Unauthorised' }, 401)
  try {
    const items = (await readItems()).sort((a, b) => Date.parse(b.uploadedAt) - Date.parse(a.uploadedAt))
    return json({ items })
  } catch (error) {
    return json({ error: `Unable to load gallery content from GitHub: ${(error as Error).message}` }, 502)
  }
}

export async function POST(req: Request) {
  if (!(await requireAdmin(req))) return json({ error: 'Unauthorised' }, 401)
  let body: { alt?: string; caption?: string; group?: Group; base64?: string }
  try { body = await req.json() as typeof body } catch { return json({ error: 'Invalid request' }, 400) }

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
    const files: CommitFile[] = [
      { path: `public${src}`, content: base64, encoding: 'base64' },
      { path: DATA, content: JSON.stringify([item, ...items], null, 2) + '\n', encoding: 'utf-8' },
    ]
    const sha = await commitFiles(files, `Add gallery image: ${caption.slice(0, 60)}`)
    return json({ sha, item })
  } catch (error) { return json({ error: (error as Error).message }, 502) }
}

export async function PATCH(req: Request) {
  if (!(await requireAdmin(req))) return json({ error: 'Unauthorised' }, 401)
  let body: { id?: string; alt?: string; caption?: string; group?: Group }
  try { body = await req.json() as typeof body } catch { return json({ error: 'Invalid request' }, 400) }
  const id = body.id ?? ''
  const alt = body.alt?.trim() ?? ''
  const caption = body.caption?.trim() ?? ''
  const group = body.group
  if (!id || !alt || alt.length > 240) return json({ error: 'Add image alt text (up to 240 characters).' }, 400)
  if (!caption || caption.length > 180) return json({ error: 'Add a caption (up to 180 characters).' }, 400)
  if (!group || !GROUPS.has(group)) return json({ error: 'Choose a valid category.' }, 400)
  try {
    const items = await readItems()
    const index = items.findIndex((item) => item.id === id)
    if (index < 0) return json({ error: 'Gallery picture not found.' }, 404)
    items[index] = { ...items[index], alt, caption, group }
    const sha = await saveItems(items, `Update gallery details: ${caption.slice(0, 60)}`)
    return json({ sha, item: items[index] })
  } catch (error) { return json({ error: (error as Error).message }, 502) }
}

export async function DELETE(req: Request) {
  if (!(await requireAdmin(req))) return json({ error: 'Unauthorised' }, 401)
  let body: { id?: string }
  try { body = await req.json() as typeof body } catch { return json({ error: 'Invalid request' }, 400) }
  if (!body.id) return json({ error: 'Gallery picture id is required.' }, 400)
  try {
    const items = await readItems()
    const target = items.find((item) => item.id === body.id)
    if (!target) return json({ error: 'Gallery picture not found.' }, 404)
    if (!/^\\/gallery\\/[A-Za-z0-9-]+\\.jpg$/.test(target.src)) return json({ error: 'Invalid gallery image path.' }, 400)
    const sha = await commitFiles(
      [{ path: DATA, content: JSON.stringify(items.filter((item) => item.id !== body.id), null, 2) + '\n', encoding: 'utf-8' }],
      `Remove gallery image: ${target.caption.slice(0, 60)}`,
      [`public${target.src}`],
    )
    return json({ sha, id: body.id })
  } catch (error) { return json({ error: (error as Error).message }, 502) }
}
