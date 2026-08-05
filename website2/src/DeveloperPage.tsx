import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import TriangleTransition from './TriangleTransition'
import showcaseData from './contentShowcase.json'
import './App.css'

const keepPatternVisible = () => undefined
const verticalOffsets = [30, -24, 46, -38, 34, -28, 42, -36]
const rotations = [-5, 4, -3, 6, -5, 4, -4, 5]

type TileStyle = CSSProperties & {
  '--glass-arrival-delay': string
  '--glass-start-x': string
  '--glass-start-y': string
  '--glass-start-rotate': string
}

const getTileStyle = (index: number): TileStyle => ({
  '--glass-arrival-delay': `${2.2 + index * 0.15}s`,
  '--glass-start-x': `calc(-${100 + index * 12}vw - ${120 + index * 40}px)`,
  '--glass-start-y': `${verticalOffsets[index % verticalOffsets.length]}px`,
  '--glass-start-rotate': `${rotations[index % rotations.length]}deg`,
  zIndex: index + 1,
})

function DeveloperPage() {
  const rowRef = useRef<HTMLDivElement>(null)
  const dragState = useRef({
    pointerId: -1,
    startX: 0,
    startOffset: 0,
    lastX: 0,
    lastTime: 0,
    velocity: 0,
  })
  const dragOffsetRef = useRef(0)
  const inertiaFrameRef = useRef(0)
  const [dragOffset, setDragOffset] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  useEffect(() => () => window.cancelAnimationFrame(inertiaFrameRef.current), [])

  const getMaxDragOffset = () => (
    rowRef.current ? Math.abs(window.innerWidth - rowRef.current.offsetWidth) / 2 : 0
  )

  const updateDragOffset = (nextOffset: number) => {
    const maxOffset = getMaxDragOffset()
    const boundedOffset = Math.max(-maxOffset, Math.min(maxOffset, nextOffset))
    dragOffsetRef.current = boundedOffset
    setDragOffset(boundedOffset)
    return boundedOffset
  }

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    window.cancelAnimationFrame(inertiaFrameRef.current)
    const target = event.target instanceof Element
      ? event.target.closest<HTMLElement>('.developer-glass-unit')
      : null
    if (target?.dataset.index) setActiveIndex(Number(target.dataset.index))

    const now = performance.now()
    dragState.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startOffset: dragOffsetRef.current,
      lastX: event.clientX,
      lastTime: now,
      velocity: 0,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    setIsDragging(true)
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragState.current.pointerId !== event.pointerId || !rowRef.current) return

    const now = performance.now()
    const elapsed = Math.max(1, now - dragState.current.lastTime)
    const instantaneousVelocity = (event.clientX - dragState.current.lastX) / elapsed
    dragState.current.velocity = dragState.current.velocity * 0.65 + instantaneousVelocity * 0.35
    dragState.current.lastX = event.clientX
    dragState.current.lastTime = now
    const nextOffset = dragState.current.startOffset + event.clientX - dragState.current.startX
    updateDragOffset(nextOffset)
  }

  const finishDragging = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragState.current.pointerId !== event.pointerId) return
    const releasedVelocity = performance.now() - dragState.current.lastTime > 80
      ? 0
      : dragState.current.velocity
    dragState.current.pointerId = -1
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    setIsDragging(false)

    let velocity = releasedVelocity
    let previousTime = performance.now()
    const coast = (now: number) => {
      const elapsed = Math.min(32, now - previousTime)
      previousTime = now
      velocity *= Math.pow(0.92, elapsed / 16.67)

      const nextOffset = dragOffsetRef.current + velocity * elapsed
      const boundedOffset = updateDragOffset(nextOffset)
      if (boundedOffset !== nextOffset) velocity = 0

      if (Math.abs(velocity) > 0.01) {
        inertiaFrameRef.current = window.requestAnimationFrame(coast)
      }
    }

    if (Math.abs(velocity) > 0.01) {
      inertiaFrameRef.current = window.requestAnimationFrame(coast)
    }
  }

  return (
    <main className="developer-page">
      <TriangleTransition direction="cover" onComplete={keepPatternVisible} animate={false} />
      <div
        ref={rowRef}
        className={`developer-glass-row${isDragging ? ' is-dragging' : ''}`}
        style={{ transform: `translateX(calc(-50% + ${dragOffset}px))` }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDragging}
        onPointerCancel={finishDragging}
        aria-hidden="true"
      >
        {showcaseData.content.map((item, index) => (
          <div
            className={`developer-glass-unit${activeIndex === index ? ' is-active' : ''}`}
            data-index={index}
            data-project={item.caption}
            key={item.caption}
            style={getTileStyle(index)}
          >
            <div className="developer-glass-pair">
              <div className="developer-glass-panel developer-glass-panel--back" />
              <div className="developer-glass-panel developer-glass-panel--front" />
              <span className="developer-glass-label">{item.caption}</span>
            </div>
          </div>
        ))}
      </div>
    </main>
  )
}

export default DeveloperPage
