export type GalleryGroup = 'work' | 'tailoring' | 'personal'

export interface GalleryItem {
  /** File inside /public/gallery, e.g. "/gallery/devfest.jpg" */
  src: string
  alt: string
  caption: string
  group: GalleryGroup
}

/**
 * Add approved, optimized photographs here.
 * Keep original photos outside the repository and remove EXIF/GPS metadata
 * from public copies before adding them. See docs/gallery.md.
 */
export const gallery: GalleryItem[] = []
