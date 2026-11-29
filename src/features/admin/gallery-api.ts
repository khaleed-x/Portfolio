export type GalleryGroup = 'work' | 'tailoring' | 'personal'
export interface AdminGalleryItem {
  id: string
  src: string
  alt: string
  caption: string
  group: GalleryGroup
  uploadedAt: string
}
async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init)
  const data = await res.json().catch(() => null) as { error?: string } | null
  if (!res.ok) throw new Error(data?.error ?? `Request failed (${res.status})`)
  return data as T
}
export async function listGallery(): Promise<AdminGalleryItem[]> {
  const data = await request<{ items: AdminGalleryItem[] }>('/api/gallery')
  return data.items
}
export async function uploadGalleryItem(input: { alt: string; caption: string; group: GalleryGroup; base64: string }): Promise<{ sha: string; item: AdminGalleryItem }> {
  return request('/api/gallery', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) })
}
export async function updateGalleryItem(input: { id: string; alt: string; caption: string; group: GalleryGroup }): Promise<{ sha: string; item: AdminGalleryItem }> {
  return request('/api/gallery', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) })
}
export async function deleteGalleryItem(id: string): Promise<{ sha: string; id: string }> {
  return request('/api/gallery', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) })
}
