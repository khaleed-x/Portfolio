import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { blobToBase64, compressImage } from '@/shared/lib/compressImage'
import { DeployStatus } from './DeployStatus'
import { Icon } from './icons'
import { listGallery, uploadGalleryItem, type AdminGalleryItem, type GalleryGroup } from './gallery-api'

const labels: Record<GalleryGroup, string> = {
  work: 'Engineering & work',
  tailoring: 'Tailoring & creativity',
  personal: 'Personal moments',
}

export function GalleryManager() {
  const [items, setItems] = useState<AdminGalleryItem[] | null>(null)
  const [alt, setAlt] = useState('')
  const [caption, setCaption] = useState('')
  const [group, setGroup] = useState<GalleryGroup>('work')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [published, setPublished] = useState<{ sha: string; caption: string } | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const refresh = useCallback(() => listGallery().then(setItems).catch((e: Error) => setError(e.message)), [])
  useEffect(() => { refresh() }, [refresh])

  useEffect(() => {
    if (!file) { setPreview(''); return }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!file) return setError('Choose a picture to upload.')
    if (!alt.trim() || !caption.trim()) return setError('Add both alt text and a caption.')
    setError('')
    setBusy(true)
    try {
      const blob = await compressImage(file, { width: 1800, maxBytes: 700_000 })
      if (blob.size > 700_000) throw new Error('This image is too large after compression. Please choose a smaller image.')
      const base64 = await blobToBase64(blob)
      const result = await uploadGalleryItem({ alt: alt.trim(), caption: caption.trim(), group, base64 })
      setPublished({ sha: result.sha, caption: result.item.caption })
      setAlt('')
      setCaption('')
      setFile(null)
      if (inputRef.current) inputRef.current.value = ''
      refresh()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="ad-stack">
      <section className="ad-card">
        <div className="ad-card-head">
          <div><h3>Upload a gallery picture</h3><p className="ad-muted">Images are compressed and published with their details in one site update.</p></div>
        </div>
        {error && <div className="ad-alert">{error}</div>}
        <form className="gallery-upload-form" onSubmit={submit}>
          <label className="admin-field">Picture
            <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>
          {preview && <img className="gallery-upload-preview" src={preview} alt="Selected upload preview" />}
          <label className="admin-field">Description / caption
            <input maxLength={180} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="A short description shown below the picture" />
          </label>
          <label className="admin-field">Image alt text
            <input maxLength={240} value={alt} onChange={(e) => setAlt(e.target.value)} placeholder="Describe what is visible for accessibility" />
          </label>
          <label className="admin-field">Category
            <select value={group} onChange={(e) => setGroup(e.target.value as GalleryGroup)}>
              {Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <button className="pbtn pbtn-primary" type="submit" disabled={busy}>{busy ? 'Uploading…' : <><Icon name="plus" size={17} /> Upload picture</>}</button>
        </form>
      </section>

      {published && <section className="ad-card ad-done">
        <span className="ad-status ok">✓</span>
        <h3>Gallery picture saved</h3>
        <p className="ad-muted">“{published.caption}” will appear first in its category after deployment.</p>
        <DeployStatus sha={published.sha} />
      </section>}

      <section className="ad-card">
        <div className="ad-card-head"><div><h3>Current gallery</h3><p className="ad-muted">{items ? `${items.length} pictures · newest uploads first` : 'Loading gallery…'}</p></div></div>
        <div className="gallery-admin-list">
          {items?.map((item) => <article className="gallery-admin-item" key={item.id}>
            <img src={item.src} alt="" loading="lazy" />
            <div><b>{item.caption}</b><small>{labels[item.group]} · {new Date(item.uploadedAt).toLocaleDateString('en-GB')}</small></div>
          </article>)}
        </div>
      </section>
    </div>
  )
}
