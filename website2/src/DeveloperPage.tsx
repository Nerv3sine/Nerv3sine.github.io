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
const edgeTileCount = 15
const developerTiles = [
  ...Array<null>(edgeTileCount).fill(null),
  ...showcaseData.content,
  ...Array<null>(edgeTileCount).fill(null),
]
const verticalOffsets = [30, -24, 46, -38, 34, -28, 42, -36]
const rotations = [-5, 4, -3, 6, -5, 4, -4, 5]

type TileStyle = CSSProperties & {
  '--glass-arrival-delay': string
  '--glass-start-x': string
  '--glass-start-y': string
  '--glass-start-rotate': string
}

const getTileStyle = (animationIndex: number, stackIndex: number): TileStyle => ({
  '--glass-arrival-delay': `${2.2 + animationIndex * 0.15}s`,
  '--glass-start-x': `calc(-${100 + animationIndex * 12}vw - ${120 + animationIndex * 40}px)`,
  '--glass-start-y': `${verticalOffsets[animationIndex % verticalOffsets.length]}px`,
  '--glass-start-rotate': `${rotations[animationIndex % rotations.length]}deg`,
  zIndex: stackIndex + 1,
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
  const [activeIndex, setActiveIndex] = useState(edgeTileCount)
  const selectedProject = developerTiles[activeIndex]
  const selectedCaption = selectedProject?.caption ?? ''
  const displayedTitleRef = useRef(selectedCaption)
  const [titleTransition, setTitleTransition] = useState({
    current: selectedCaption,
    previous: null as string | null,
  })

  useEffect(() => () => window.cancelAnimationFrame(inertiaFrameRef.current), [])
  useEffect(() => {
    if (displayedTitleRef.current === selectedCaption) return

    const previous = displayedTitleRef.current
    displayedTitleRef.current = selectedCaption
    setTitleTransition({ current: selectedCaption, previous })
    const timeout = window.setTimeout(() => {
      setTitleTransition(({ current }) => ({ current, previous: null }))
    }, 420)
    return () => window.clearTimeout(timeout)
  }, [selectedCaption])

  const getSelectableBounds = () => {
    const row = rowRef.current
    const selectableTiles = row?.querySelectorAll<HTMLElement>('.developer-glass-unit[data-selectable="true"]')
    const firstTile = selectableTiles?.[0]
    const lastTile = selectableTiles?.[selectableTiles.length - 1]
    if (!row || !firstTile || !lastTile) return { min: 0, max: 0 }

    const rowCenter = row.offsetWidth / 2
    return {
      min: rowCenter - (lastTile.offsetLeft + lastTile.offsetWidth / 2),
      max: rowCenter - (firstTile.offsetLeft + firstTile.offsetWidth / 2),
    }
  }

  const getDragBounds = () => {
    const selectableBounds = getSelectableBounds()
    const firstTile = rowRef.current?.querySelector<HTMLElement>('.developer-glass-unit')
    const overscrollAllowance = (firstTile?.offsetWidth ?? 0) * 0.12
    return {
      min: selectableBounds.min - overscrollAllowance,
      max: selectableBounds.max + overscrollAllowance,
    }
  }

  const updateDragOffset = (nextOffset: number) => {
    const { min, max } = getDragBounds()
    const boundedOffset = Math.max(min, Math.min(max, nextOffset))
    dragOffsetRef.current = boundedOffset
    setDragOffset(boundedOffset)
    return boundedOffset
  }

  const settleToEdge = (targetOffset: number) => {
    const startOffset = dragOffsetRef.current
    const distance = targetOffset - startOffset
    if (Math.abs(distance) < 0.5) {
      updateDragOffset(targetOffset)
      return
    }

    const startedAt = performance.now()
    const duration = 560
    const settle = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration)
      const easedProgress = 1 - Math.pow(1 - progress, 3)
      updateDragOffset(startOffset + distance * easedProgress)

      if (progress < 1) {
        inertiaFrameRef.current = window.requestAnimationFrame(settle)
      }
    }

    inertiaFrameRef.current = window.requestAnimationFrame(settle)
  }

  const settleSelectableOverscroll = () => {
    const { min, max } = getSelectableBounds()
    if (dragOffsetRef.current < min) settleToEdge(min)
    else if (dragOffsetRef.current > max) settleToEdge(max)
  }

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    window.cancelAnimationFrame(inertiaFrameRef.current)
    const target = event.target instanceof Element
      ? event.target.closest<HTMLElement>('.developer-glass-unit')
      : null
    if (target?.dataset.selectable === 'true' && target.dataset.index) {
      setActiveIndex(Number(target.dataset.index))
    }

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
    const dragDistance = event.clientX - dragState.current.startX
    const releasedVelocity = performance.now() - dragState.current.lastTime > 80
      ? 0
      : dragState.current.velocity
    dragState.current.pointerId = -1
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    setIsDragging(false)

    if (Math.abs(dragDistance) < 3 && Math.abs(releasedVelocity) <= 0.02) return

    let velocity = releasedVelocity
    let previousTime = performance.now()
    const coastStartedAt = previousTime
    const coast = (now: number) => {
      const elapsed = Math.min(32, now - previousTime)
      previousTime = now
      velocity *= Math.pow(0.92, elapsed / 16.67)

      const nextOffset = dragOffsetRef.current + velocity * elapsed
      const boundedOffset = updateDragOffset(nextOffset)
      if (boundedOffset !== nextOffset) velocity = 0

      if (Math.abs(velocity) > 0.01 && now - coastStartedAt < 450) {
        inertiaFrameRef.current = window.requestAnimationFrame(coast)
      } else {
        settleSelectableOverscroll()
      }
    }

    if (Math.abs(velocity) > 0.01) {
      inertiaFrameRef.current = window.requestAnimationFrame(coast)
    } else {
      settleSelectableOverscroll()
    }
  }

  return (
    <main className="developer-page">
      <TriangleTransition direction="cover" onComplete={keepPatternVisible} animate={false} />
      <h3 className="developer-selected-title" aria-live="polite">
        {titleTransition.previous && (
          <span className="developer-selected-title-previous" aria-hidden="true">
            {titleTransition.previous}
          </span>
        )}
        <span className="developer-selected-title-current" key={titleTransition.current}>
          {titleTransition.current}
        </span>
      </h3>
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
        {developerTiles.map((item, index) => (
          <div
            className={`developer-glass-unit${item ? '' : ' is-placeholder'}${activeIndex === index ? ' is-active' : ''}`}
            data-index={index}
            data-project={item?.caption}
            data-selectable={Boolean(item)}
            key={item ? `project-${item.caption}` : `placeholder-${index}`}
            style={getTileStyle(item ? index - edgeTileCount : 0, index)}
          >
            <div className="developer-glass-pair">
              <div className="developer-glass-panel developer-glass-panel--back" />
              <div className="developer-glass-panel developer-glass-panel--front" />
              {item && <span className="developer-glass-label">{item.caption}</span>}
            </div>
          </div>
        ))}
      </div>
    </main>
  )
}

export default DeveloperPage
