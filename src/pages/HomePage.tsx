import { Link } from 'react-router-dom'
import {
  Hero,
  About,
  Services,
  Skills,
  Experience,
  Education,
  Contact,
} from '@/features/profile'
import { ProjectsSection } from '@/features/projects'
import { PostCard, posts } from '@/features/blog'
import { Gallery } from '@/features/gallery/Gallery'
import { gallery } from '@/content/gallery'
import { Marquee } from '@/shared/ui/Marquee'
import { SectionHeader } from '@/shared/ui/SectionHeader'


export function HomePage() {
  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  const latest = posts.slice(0, 2)

  return (
    <>
      <Hero onNavigate={goTo} />
      <Marquee />
      <About />
      <Services />
      <ProjectsSection />
      <Skills />
      <Experience />
      <Education />
      {gallery.length > 0 && (
        <section className="section" id="gallery-preview">
          <SectionHeader eyebrow="// Moments & work" title="A glimpse into" emphasis="my world" />
          <Gallery grouped={false} limit={3} showGroupHeadings={false} />
          <p className="section-more"><Link to="/gallery" className="project-link">Explore the gallery →</Link></p>
        </section>
      )}
      {latest.length > 0 && (
        <section className="section" id="writing">
          <SectionHeader eyebrow="// 06 — Blogs" title="Latest" emphasis="Blogs" />
          <div className="projects-grid">
            {latest.map((p) => <PostCard key={p.slug} post={p} />)}
          </div>
          <p className="section-more"><Link to="/blog" className="project-link">All posts →</Link></p>
        </section>
      )}
      <section className="section section-alt" id="about-preview">
        <SectionHeader eyebrow="// About" title="Beyond the" emphasis="code" />
        <div className="about-body">
          <p>There is more to my journey than the projects I build. Explore the experiences, interests and milestones that have shaped me along the way.</p>
        </div>
        <p className="section-more"><Link to="/about" className="project-link">More about me →</Link></p>
      </section>
      <Contact />
    </>
  )
}
