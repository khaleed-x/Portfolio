import { Gallery } from '@/features/gallery/Gallery'
import { usePageTitle } from '@/shared/hooks/usePageTitle'
import { SectionHeader } from '@/shared/ui/SectionHeader'

export function GalleryPage() {
  usePageTitle('Gallery · Khalid Oyekunle')
  return (
    <section className="section page-top">
      <SectionHeader eyebrow="// Gallery" title="Moments &" emphasis="work" />
      <Gallery grouped={false} />
    </section>
  )
}
