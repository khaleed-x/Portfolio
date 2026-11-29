import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { blobToBase64, compressImage } from '@/shared/lib/compressImage'
import { DeployStatus } from './DeployStatus'
import { Icon } from './icons'
import { deleteGalleryItem, listGallery, updateGalleryItem, uploadGalleryItem, type AdminGalleryItem, type GalleryGroup } from './gallery-api'

const labels: Record<GalleryGroup, string> = {
  work: 'Engineering & work',
  tailoring: 'Tailoring & creativity',
  personal: 'Personal moments',
}

export function GalleryManager() {
  const [items, setItems] = useState<AdminGalleryItem[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [alt, setAlt] = useState('')
  const [caption, setCaption] = useState('')
  const [group, setGroup] = useState<GalleryGroup>('work')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [published, setPublished] = useState<{ sha: string; message: string } | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setItems(await listGallery())
    } catch (e) {
      setItems(null)
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => { void refresh() }, [refresh])

  useEffect(() => {
    if (!file) { setPreview(''); return }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const resetForm = () => {
    setAlt(''); setCaption(''); setGroup('work'); setFile(null); setEditingId(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!alt.trim() || !caption.trim()) return setError('Add both alt text and a caption.')
    setError(''); setBusy(true); setPublished(null)
    try {
      let result: { sha: string }
      if (editingId) {
        result = await updateGalleryItem({ id: editingId, alt: alt.trim(), caption: caption.trim(), group })
        setPublished({ sha: result.sha, message: 'Your gallery changes are saved and will appear after deployment.' })
      } else {
        if (!file) throw new Error('Choose a picture to upload.')
        const blob = await compressImage(file, { width: 1800, maxBytes: 700_000 })
        if (blob.size > 700_000) throw new Error('This image is too large after compression. Please choose a smaller image.')
        const base64 = await blobToBase64(blob)
        result = await uploadGalleryItem({ alt: alt.trim(), caption: caption.trim(), group, base64 })
        setPublished({ sha: result.sha, message: 'Your new picture will appear first in its category after deployment.' })
      }
      resetForm()
      await refresh()
    } catch (err) { setError((err as Error).message) }
    finally { setBusy(false) }
  }

  const startEdit = (item: AdminGalleryItem) => {
    setEditingId(item.id); setAlt(item.alt); setCaption(item.caption); setGroup(item.group); setFile(null)
    setError(''); setPublished(null)
    if (inputRef.current) inputRef.current.value = ''
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const remove = async (item: AdminGalleryItem) => {
    if (!window.confirm(`Remove “${item.caption}” from the public gallery?`)) return
    setError(''); setBusy(true); setPublished(null)
    try {
      const result = await deleteGalleryItem(item.id)
      setPublished({ sha: result.sha, message: 'The picture has been removed from the gallery. The original image file remains in repository history.' })
      if (editingId === item.id) resetForm()
      await refresh()
    } catch (err) { setError((err as Error).message) }
    finally { setBusy(false) }
  }

  return (
    <div className="ad-stack">
      <section className="ad-card">
        <div className="ad-card-head">
          <div><h3>{editingId ? 'Edit gallery picture' : 'Upload a gallery picture'}</h3><p className="ad-muted">Add a picture, describe it and choose where it belongs. Images are compressed before publishing.</p></div>
        </div>
        {error && <div className="ad-alert" role="alert">{error}</div>}
        <form className="gallery-upload-form" onSubmit={submit}>
          {!editingId && <label className="admin-field">Picture
            <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>}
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
          <div className="admin-row">
            <button className="pbtn pbtn-primary" type="submit" disabled={busy}>{busy ? 'Saving…' : editingId ? 'Save changes' : <><Icon name="plus" size={17} /> Upload picture</>}</button>
            {editingId && <button className="pbtn pbtn-ghost" type="button" disabled={busy} onClick={resetForm}>Cancel</button>}
          </div>
        </form>
      </section>

      {published && <section className="ad-card ad-done">
        <span className="ad-status ok">✓</span>
        <h3>Gallery updated</h3>
        <p className="ad-muted">{published.message}</p>
        <DeployStatus sha={published.sha} />
      </section>}

      <section className="ad-card">
        <div className="ad-card-head"><div><h3>Current gallery</h3><p className="ad-muted">{loading ? 'Loading gallery…' : items ? `${items.length} pictures · newest uploads first` : 'Gallery could not be loaded'}</p></div><button className="ad-chip-btn" type="button" onClick={() => void refresh()}>Refresh</button></div>
        <div className="gallery-admin-list">
          {items?.map((item) => <article className="gallery-admin-item" key={item.id}>
            <img src={item.src} alt="" loading="lazy" />
            <div className="gallery-admin-details"><b>{item.caption}</b><small>{labels[item.group]} · {new Date(item.uploadedAt).toLocaleDateString('en-GB')}</small><div className="gallery-admin-actions">
              <button className="ad-chip-btn" type="button" disabled={busy} onClick={() => startEdit(item)}>Edit</button>
              <button className="ad-chip-btn gallery-delete" type="button" disabled={busy} onClick={() => void remove(item)}>Remove</button>
            </div></div>
          </article>)}
          {loading && <p className="ad-muted">Connecting to the gallery content store…</p>}
          {!loading && items === null && <p className="ad-muted">The gallery could not be retrieved. Use Refresh to try again, or check the GitHub connection on the System page.</p>}
          {items?.length === 0 && <p className="ad-muted">No pictures yet. Upload your first one above.</p>}
        </div>
      </section>
    </div>
  )
}
