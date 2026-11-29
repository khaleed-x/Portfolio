import data from './gallery.json'

export type GalleryGroup = 'work' | 'tailoring' | 'personal'

export interface GalleryItem {
  id: string
  src: string
  alt: string
  caption: string
  group: GalleryGroup
  uploadedAt: string
}

/** New uploads are shown first across the public gallery. */
export const gallery: GalleryItem[] = [...data].sort(
  (a, b) => Date.parse(b.uploadedAt) - Date.parse(a.uploadedAt),
)
