import { useEffect, useRef, useState, type TouchEvent as ReactTouchEvent } from 'react'
import { gallery, type GalleryGroup } from '@/content/gallery'

const sections: { id: GalleryGroup; eyebrow: string; title: string; emphasis: string }[] = [
  { id: 'work', eyebrow: '// Work', title: 'Engineering', emphasis: 'journey' },
  { id: 'tailoring', eyebrow: '// Life', title: 'Tailoring &', emphasis: 'creativity' },
  { id: 'personal', eyebrow: '// Life', title: 'Personal', emphasis: 'moments' },
]

interface LightboxProps {
  items: typeof gallery
  index: number
  onIndex: (i: number) => void
  onClose: () => void
}

function Lightbox({ items, index, onIndex, onClose }: LightboxProps) {
  const startX = useRef<number | null>(null)
  const n = items.length
  const item = items[index]

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') onIndex((index + 1) % n)
      if (e.key === 'ArrowLeft') onIndex((index - 1 + n) % n)
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [index, n, onIndex, onClose])

  const onTouchEnd = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (startX.current === null) return
    const dx = e.changedTouches[0].clientX - startX.current
    startX.current = null
    if (Math.abs(dx) > 50) onIndex((index + (dx < 0 ? 1 : -1) + n) % n)
  }

  return (
    <div
      className="lb"
      role="dialog"
      aria-modal="true"
      aria-label={item.caption}
      onClick={onClose}
      onTouchStart={(e) => { startX.current = e.touches[0].clientX }}
      onTouchEnd={onTouchEnd}
    >
      <button className="lb-close" onClick={onClose} aria-label="Close">✕</button>
      {n > 1 && <button className="lb-nav prev" onClick={(e) => { e.stopPropagation(); onIndex((index - 1 + n) % n) }} aria-label="Previous">‹</button>}
      <figure onClick={(e) => e.stopPropagation()}>
        <img src={item.src} alt={item.alt} />
        <figcaption>{item.caption} <span>{index + 1} / {n}</span></figcaption>
      </figure>
      {n > 1 && <button className="lb-nav next" onClick={(e) => { e.stopPropagation(); onIndex((index + 1) % n) }} aria-label="Next">›</button>}
    </div>
  )
}

export function Gallery({ grouped = true, limit, showGroupHeadings = true }: { grouped?: boolean; limit?: number; showGroupHeadings?: boolean }) {
  const [open, setOpen] = useState<{ items: typeof gallery; index: number } | null>(null)
  const visibleItems = typeof limit === 'number' ? gallery.slice(0, limit) : gallery

  if (gallery.length === 0) return null

  return (
    <>
      {!grouped ? (
        <section className="gal-section" aria-label="All gallery pictures">
          {showGroupHeadings && (
            <div className="gal-category-headings">
              {sections.map((section) => (
                <div className="gal-heading" key={section.id}>
                  <p className="gal-eyebrow">{section.eyebrow}</p>
                  <h3>{section.title} <em>{section.emphasis}</em></h3>
                </div>
              ))}
            </div>
          )}
          <div className="gal">
            {visibleItems.map((item, index) => (
              <button key={item.id} className="gal-item" onClick={() => setOpen({ items: visibleItems, index })} aria-label={`Open: ${item.caption}`}>
                <img src={item.src} alt={item.alt} loading="lazy" />
                <span>{item.caption}</span>
              </button>
            ))}
          </div>
        </section>
      ) : sections.map((section) => {
        const items = gallery.filter((item) => item.group === section.id)
        if (items.length === 0) return null

        return (
          <section className="gal-section" key={section.id} aria-labelledby={`gallery-${section.id}`}>
            <div className="gal-heading">
              <p className="gal-eyebrow">{section.eyebrow}</p>
              <h3 id={`gallery-${section.id}`}>{section.title} <em>{section.emphasis}</em></h3>
            </div>
            <div className="gal">
              {items.map((item, index) => (
                <button
                  key={item.src}
                  className="gal-item"
                  onClick={() => setOpen({ items, index })}
                  aria-label={`Open: ${item.caption}`}
                >
                  <img src={item.src} alt={item.alt} loading="lazy" />
                  <span>{item.caption}</span>
                </button>
              ))}
            </div>
          </section>
        )
      })}
      {open !== null && (
        <Lightbox
          items={open.items}
          index={open.index}
          onIndex={(index) => setOpen((current) => current ? { ...current, index } : null)}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  )
}
