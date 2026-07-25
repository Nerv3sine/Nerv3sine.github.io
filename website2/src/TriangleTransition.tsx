import { useLayoutEffect, useRef } from 'react'

type Point = readonly [number, number]

type Triangle = {
  points: readonly [Point, Point, Point]
  centerX: number
  centerY: number
  delay: number
}

type TriangleTransitionProps = {
  direction: 'cover' | 'reveal'
  onComplete: () => void
  animate?: boolean
}

const TOTAL_DURATION = 2000
const TRIANGLE_DURATION = 520
const MAX_DELAY = 1230

function TriangleTransition({ direction, onComplete, animate = true }: TriangleTransitionProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useLayoutEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    const settledCanvas = document.createElement('canvas')
    const settledContext = settledCanvas.getContext('2d')
    if (!canvas || !context || !settledContext) return

    let animationFrame = 0
    let animationWidth = window.innerWidth
    let animationHeight = window.innerHeight
    let triangles: Triangle[] = []
    let activeTriangles: Triangle[] = []
    let nextTriangleIndex = 0
    const startedAt = performance.now()

    const configureContext = (target: CanvasRenderingContext2D) => {
      target.fillStyle = '#fff'
      target.strokeStyle = '#A0D0A0'
      target.lineWidth = 0.5
      target.lineJoin = 'round'
    }

    const traceTriangle = (target: CanvasRenderingContext2D, triangle: Triangle, scale: number) => {
      target.beginPath()

      triangle.points.forEach(([x, y], index) => {
        const scaledX = triangle.centerX + (x - triangle.centerX) * scale
        const scaledY = triangle.centerY + (y - triangle.centerY) * scale
        if (index === 0) target.moveTo(scaledX, scaledY)
        else target.lineTo(scaledX, scaledY)
      })

      target.closePath()
    }

    const paintTriangle = (target: CanvasRenderingContext2D, triangle: Triangle, scale: number) => {
      traceTriangle(target, triangle, scale)
      target.fill()
      target.stroke()
    }

    const eraseTriangle = (triangle: Triangle) => {
      settledContext.save()
      settledContext.globalCompositeOperation = 'destination-out'
      settledContext.lineWidth = 1
      traceTriangle(settledContext, triangle, 1)
      settledContext.fill()
      settledContext.stroke()
      settledContext.restore()
    }

    const getAnimationDelay = (triangle: Triangle) => (
      direction === 'cover' ? triangle.delay : MAX_DELAY - triangle.delay
    )

    const createTriangle = (points: readonly [Point, Point, Point], width: number, height: number) => {
      const centerX = (points[0][0] + points[1][0] + points[2][0]) / 3
      const centerY = (points[0][1] + points[1][1] + points[2][1]) / 3
      const edgeDistance = Math.max(0, Math.min(centerX, width - centerX, centerY, height - centerY))
      const edgeProgress = Math.min(1, edgeDistance / (Math.min(width, height) / 2))

      triangles.push({
        points,
        centerX,
        centerY,
        delay: Math.pow(edgeProgress, 0.82) * MAX_DELAY,
      })
    }

    const sizeCanvas = () => {
      const width = window.innerWidth
      const height = window.innerHeight
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5)
      const side = Math.max(27, Math.min(43, width / 28))
      const triangleHeight = side * Math.sqrt(3) / 2
      const rowCount = Math.ceil(height / triangleHeight) + 3
      const columnCount = Math.ceil(width / side) + 4

      animationWidth = width
      animationHeight = height
      canvas.width = Math.ceil(width * pixelRatio)
      canvas.height = Math.ceil(height * pixelRatio)
      settledCanvas.width = canvas.width
      settledCanvas.height = canvas.height
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
      settledContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
      configureContext(context)
      configureContext(settledContext)
      triangles = []
      activeTriangles = []
      nextTriangleIndex = 0

      for (let row = -1; row < rowCount; row += 1) {
        const y = row * triangleHeight
        const topOffset = Math.abs(row % 2) * side / 2
        const bottomOffset = Math.abs((row + 1) % 2) * side / 2
        const bottomY = y + triangleHeight

        for (let column = -2; column < columnCount; column += 1) {
          const topLeft: Point = [topOffset + column * side, y]
          const topRight: Point = [topLeft[0] + side, y]
          const bottomLeft: Point = [bottomOffset + column * side, bottomY]
          const bottomRight: Point = [bottomLeft[0] + side, bottomY]

          if (bottomOffset > topOffset) {
            createTriangle([topLeft, topRight, bottomLeft], width, height)
            createTriangle([topRight, bottomRight, bottomLeft], width, height)
          } else {
            createTriangle([topLeft, topRight, bottomRight], width, height)
            createTriangle([topLeft, bottomRight, bottomLeft], width, height)
          }
        }
      }

      triangles.sort((first, second) => getAnimationDelay(first) - getAnimationDelay(second))

      if (direction === 'reveal' || !animate) {
        triangles.forEach((triangle) => paintTriangle(settledContext, triangle, 1))
      }

      if (!animate) {
        context.clearRect(0, 0, animationWidth, animationHeight)
        context.drawImage(
          settledCanvas,
          0,
          0,
          settledCanvas.width,
          settledCanvas.height,
          0,
          0,
          animationWidth,
          animationHeight,
        )
      }
    }

    const draw = (now: number) => {
      const elapsed = now - startedAt

      while (
        nextTriangleIndex < triangles.length
        && getAnimationDelay(triangles[nextTriangleIndex]) <= elapsed
      ) {
        const triangle = triangles[nextTriangleIndex]
        if (direction === 'reveal') eraseTriangle(triangle)
        activeTriangles.push(triangle)
        nextTriangleIndex += 1
      }

      const trianglesToDraw: Array<{ triangle: Triangle; scale: number }> = []
      const stillActive: Triangle[] = []

      for (const triangle of activeTriangles) {
        const progress = (elapsed - getAnimationDelay(triangle)) / TRIANGLE_DURATION

        if (progress >= 1) {
          if (direction === 'cover') paintTriangle(settledContext, triangle, 1)
          continue
        }

        stillActive.push(triangle)
        trianglesToDraw.push({
          triangle,
          scale: direction === 'cover' ? progress : 1 - progress,
        })
      }

      activeTriangles = stillActive
      context.clearRect(0, 0, animationWidth, animationHeight)
      context.drawImage(
        settledCanvas,
        0,
        0,
        settledCanvas.width,
        settledCanvas.height,
        0,
        0,
        animationWidth,
        animationHeight,
      )

      trianglesToDraw.forEach(({ triangle, scale }) => paintTriangle(context, triangle, scale))

      if (elapsed < TOTAL_DURATION) {
        animationFrame = window.requestAnimationFrame(draw)
      } else {
        onComplete()
      }
    }

    sizeCanvas()
    window.addEventListener('resize', sizeCanvas)
    if (animate) animationFrame = window.requestAnimationFrame(draw)

    return () => {
      window.removeEventListener('resize', sizeCanvas)
      window.cancelAnimationFrame(animationFrame)
    }
  }, [animate, direction, onComplete])

  return <canvas ref={canvasRef} className="triangle-transition-canvas" aria-hidden="true" />
}

export default TriangleTransition
