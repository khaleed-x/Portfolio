export type GalleryGroup = 'work' | 'tailoring' | 'personal'

export interface GalleryItem {
  /** Public URL for an image stored inside /public/gallery. */
  src: string
  alt: string
  caption: string
  group: GalleryGroup
}

/**
 * Approved photographs for the About page.
 * Keep original photos outside the repository and remove EXIF/GPS metadata
 * from public copies before adding them. See docs/gallery.md.
 */
export const gallery: GalleryItem[] = [
  // Work — Engineering journey
  {
    src: '/gallery/devfest-event.jpg',
    alt: 'Attending a DevFest technology community event',
    caption: 'A moment from DevFest.',
    group: 'work',
  },
  {
    src: '/gallery/softcodtech-classroom.jpg',
    alt: 'A classroom setting during the SoftCodTech learning experience',
    caption: 'Learning and growing with SoftCodTech.',
    group: 'work',
  },
  {
    src: '/gallery/softcodtech-group-outdoors.jpg',
    alt: 'Group photograph with fellow SoftCodTech participants',
    caption: 'The people who made the learning journey memorable.',
    group: 'work',
  },
  {
    src: '/gallery/tech-community-moment.jpg',
    alt: 'A moment spent with the technology community',
    caption: 'Connecting with the wider tech community.',
    group: 'work',
  },
  {
    src: '/gallery/nacos-certificate.jpg',
    alt: 'Certificate recognising participation in NACOS activities',
    caption: 'A milestone from my NACOS journey.',
    group: 'work',
  },
  {
    src: '/gallery/softcodtech-certificate.jpg',
    alt: 'SoftCodTech certificate of completion',
    caption: 'A milestone from my SoftCodTech experience.',
    group: 'work',
  },
  {
    src: '/gallery/coding-at-home.jpg',
    alt: 'Working on code at a desk at home',
    caption: 'A familiar scene: building and learning from home.',
    group: 'work',
  },
  {
    src: '/gallery/coding-room-selfie.jpg',
    alt: 'A selfie in a room used for coding and learning',
    caption: 'A snapshot from my coding days.',
    group: 'work',
  },

  // Life — Tailoring & creativity
  {
    src: '/gallery/black-tailored-garment.jpg',
    alt: 'Black tailored garment with patterned decorative details',
    caption: 'A finished piece, made with care.',
    group: 'tailoring',
  },
  {
    src: '/gallery/grey-tailored-trousers.jpg',
    alt: 'Grey tailored shirt and trousers',
    caption: 'A tailored look in grey.',
    group: 'tailoring',
  },
  {
    src: '/gallery/light-blue-shirt-in-progress.jpg',
    alt: 'Light-blue garment being worked on at the sewing machine',
    caption: 'The making process, one stitch at a time.',
    group: 'tailoring',
  },
  {
    src: '/gallery/brown-tailoring-work.jpg',
    alt: 'Brown tailored garment with decorative detailing',
    caption: 'Working through the details of a brown piece.',
    group: 'tailoring',
  },
  {
    src: '/gallery/fabric-work-in-progress.jpg',
    alt: 'Fabric laid out during a tailoring project',
    caption: 'Preparing materials for the next creation.',
    group: 'tailoring',
  },
  {
    src: '/gallery/tailoring-detail.jpg',
    alt: 'Close-up detail from a tailoring project',
    caption: 'A closer look at the craft and finishing.',
    group: 'tailoring',
  },
  {
    src: '/gallery/tailoring-fabric-package.jpg',
    alt: 'Packaged fabric and materials for tailoring',
    caption: 'Materials ready for a future project.',
    group: 'tailoring',
  },

  // Life — Personal moments
  {
    src: '/gallery/formal-portrait.jpg',
    alt: 'Formal portrait wearing a black suit',
    caption: 'A formal portrait.',
    group: 'personal',
  },
  {
    src: '/gallery/fashion-store-selfie.jpg',
    alt: 'Mirror selfie inside a fashion store',
    caption: 'A little time spent around fashion and style.',
    group: 'personal',
  },
  {
    src: '/gallery/eid-navy.jpg',
    alt: 'Group photograph in traditional outfits for Eid 2026',
    caption: 'Eid 2026.',
    group: 'personal',
  },
  {
    src: '/gallery/sisters-wedding-burgundy.jpg',
    alt: 'Group photograph in traditional outfits at a family wedding',
    caption: "My sister's wedding, September 2025.",
    group: 'personal',
  },
  {
    src: '/gallery/eid-pink.jpg',
    alt: 'Group photograph in traditional outfits for Eid 2025',
    caption: 'Eid 2025.',
    group: 'personal',
  },
  {
    src: '/gallery/outdoor-personal-moment.jpg',
    alt: 'Outdoor personal photograph with friends',
    caption: 'A moment outdoors with good company.',
    group: 'personal',
  },
]
