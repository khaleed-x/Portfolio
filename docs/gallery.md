# About page gallery

The About page gallery is organized into three collections:

- **Work — Engineering journey**: conferences, learning experiences, professional milestones and development moments.
- **Life — Tailoring & creativity**: garments and tailoring process photographs.
- **Life — Personal moments**: approved personal and occasion photographs.

## Adding photographs

1. Use copies of the photographs; keep originals backed up elsewhere.
2. Remove EXIF/GPS metadata and resize large images. With ImageMagick:
   `mogrify -strip -auto-orient -resize '1600x1600>' -quality 82 *.jpg`
   You can use `exiftool -all= -overwrite_original *.jpg` to remove metadata.
3. Put the optimized files in `public/gallery/` with descriptive, lowercase filenames.
4. Add one item per image in `src/content/gallery.ts`:
   - `src`: public path such as `/gallery/devfest-event.jpg`
   - `alt`: concise description of what is visibly in the image
   - `caption`: short context for the gallery
   - `group`: `work`, `tailoring`, or `personal`
5. Aim for roughly 400 KB or less per image where practical. Use WebP where your image workflow supports it.

Only add photographs that are approved for public display. Avoid putting private certificate identifiers or other sensitive details in captions.


## Uploading from the admin panel

Gallery images can now be uploaded from `/khalid/admin` → **Gallery**. Select a picture, enter its caption and descriptive alt text, and choose one of the three collections. The browser resizes and compresses the image to JPEG before upload. The authenticated API commits the image and updated `src/content/gallery.json` together, then Vercel deploys the change. New images are ordered newest-first on the standalone `/gallery` page and within their collection on the About page.
