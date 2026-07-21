import { useCallback, useEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { Box as Cube, Camera, Terminal } from 'lucide-react'
import cherryBlossoms from './assets/cherry_blossoms.webp'
import trainRender from './assets/train_render.webp'
import snapshotRender from './assets/snapshot_render.webp'
import TriangleTransition from './TriangleTransition'
import './App.css'

const identities = [
  'a Software Developer',
  'a Photographer',
  'a 3D Enthusiast',
]

const backgrounds = [
  {
    url: snapshotRender,
    label: '"Snapshot"',
  },
  {
    url: cherryBlossoms,
    label: '"Cherry Blossoms"',
  },
  {
    url: trainRender,
    label: '"Metro Train"',
  }
]

type TransitionState =
  | { direction: 'cover'; destination: string }
  | { direction: 'reveal' }

function App() {
  const [cycle, setCycle] = useState(0)
  const [displayedText, setDisplayedText] = useState(identities[0])
  const [transition, setTransition] = useState<TransitionState | null>(null)
  const textRef = useRef(identities[0])

  useEffect(() => {
    const interval = window.setInterval(() => {
      setCycle((current) => current + 1)
    }, 5000)

    return () => window.clearInterval(interval)
  }, [])

  useEffect(() => {
    const target = identities[cycle % identities.length]
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (reduceMotion || textRef.current === target) {
      textRef.current = target
      setDisplayedText(target)
      return
    }

    let timeout = 0
    let typingIndex = 0
    let isDeleting = true

    const updateText = (value: string) => {
      textRef.current = value
      setDisplayedText(value)
    }

    const animate = () => {
      if (isDeleting) {
        if (textRef.current.length > 0) {
          updateText(textRef.current.slice(0, -1))
          timeout = window.setTimeout(animate, 34)
          return
        }

        isDeleting = false
        timeout = window.setTimeout(animate, 180)
        return
      }

      if (typingIndex < target.length) {
        typingIndex += 1
        updateText(target.slice(0, typingIndex))
        timeout = window.setTimeout(animate, 58)
      }
    }

    timeout = window.setTimeout(animate, 100)
    return () => window.clearTimeout(timeout)
  }, [cycle])

  useEffect(() => {
    const revealAfterBackNavigation = (event: PageTransitionEvent) => {
      if (!event.persisted) return

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setTransition(null)
        return
      }

      setTransition({ direction: 'reveal' })
    }

    window.addEventListener('pageshow', revealAfterBackNavigation)
    return () => window.removeEventListener('pageshow', revealAfterBackNavigation)
  }, [])

  const handleSoftwareLink = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()

    if (transition) return

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      window.location.assign(event.currentTarget.href)
      return
    }

    setTransition({ direction: 'cover', destination: event.currentTarget.href })
  }

  const finishTransition = useCallback(() => {
    if (transition?.direction === 'cover') {
      window.location.assign(transition.destination)
      return
    }

    setTransition(null)
  }, [transition])

  const activeBackground = cycle % backgrounds.length

  return (
    <main className="portfolio-shell">
      <div className="backgrounds" aria-hidden="true">
        {backgrounds.map((background, index) => (
          <div
            className={`background ${index === activeBackground ? 'is-active' : ''}`}
            key={background.url}
            style={{ backgroundImage: `url(${background.url})` }}
          />
        ))}
        <div className="background-shade" />
        <div className="background-grain" />
      </div>

      <header className="site-header">
        <a className="wordmark" href="#top" aria-label="Jason — home">
          JC<span>.</span>
        </a>
        <p className="availability"><span /> Available for thoughtful work</p>
      </header>

      <section className="hero" id="top">
        {/* <p className="eyebrow"><span>01</span> Hello, world</p> */}
        <h2>Hey there!</h2>
        <h1>
          <div id='nameIntro'><div>I&apos;m</div><div id='nameDisp'>Jason Cai</div></div>
          <span className="editor-line">
            <span className="editor-prefix" aria-hidden="true">›</span>
            <span className="changing-text" aria-live="polite">{displayedText}</span>
            <span className="cursor" aria-hidden="true" />
          </span>
        </h1>

        <nav className="discipline-links" aria-label="Explore Jason's work">
          <a href="https://www.google.com/" onClick={handleSoftwareLink} aria-label="Software development work">
            <span className="discipline-icon" aria-hidden="true"><Terminal /></span>
          </a>
          <a href="https://www.instagram.com/jc_visionairy/" target="_blank" rel="noreferrer" aria-label="Photography work">
            <span className="discipline-icon" aria-hidden="true"><Camera /></span>
          </a>
          <a href="https://www.instagram.com/project_cjs/" target="_blank" rel="noreferrer" aria-label="3D work">
            <span className="discipline-icon" aria-hidden="true"><Cube /></span>
          </a>
        </nav>
      </section>

      <footer className="site-footer">
        <p className="photo-label"><p>{backgrounds[activeBackground].label}</p><div>-</div><span>0{activeBackground + 1} / 03</span></p>
        <div className="social-links">
          <a href="https://github.com/nerv3sine" target="_blank" rel="noreferrer" aria-label="Jason on GitHub">
            <svg aria-hidden="true" viewBox="0 0 19 19"><use href="/icons.svg#github-icon" /></svg>
          </a>
          <a className="linkedin-mark" href="https://www.linkedin.com/in/jasoncai7/" target="_blank" rel="noreferrer" aria-label="Jason on LinkedIn">
            <span aria-hidden="true">in</span>
          </a>
        </div>
      </footer>

      {transition && (
        <TriangleTransition direction={transition.direction} onComplete={finishTransition} />
      )}
    </main>
  )
}

export default App
