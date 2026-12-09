import { observeReducedMotion, prefersReducedMotion } from "@opencode/ui/motion"
import { onCleanup, onMount } from "solid-js"

const GAP = 30

const RADIUS = 1.65

const REACH = 150

const PUSH = 34

const EASE = 0.14

const TAU = Math.PI * 2

type Dot = {
  hx: number
  hy: number
  x: number
  y: number
  ring: number
}

/**
 * A field of small circles behind the empty session. Dots ease away from the pointer and back home when it
 * leaves. The canvas never takes hits; the window reports the pointer.
 */
export function NewSessionDotField() {
  let canvas!: HTMLCanvasElement

  onMount(() => onCleanup(mountDotField(canvas)))

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      data-slot="new-session-dot-field"
      class="pointer-events-none absolute inset-0 size-full -z-[20] text-v2-text-text-base"
    />
  )
}

function mountDotField(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d")

  if (!context) return () => {}

  const ctx = context

  const dots: Dot[] = []
  const pointer = { x: 0, y: 0, active: false }
  const origin = { left: 0, top: 0 }
  let color = readColor(canvas)
  let reduced = prefersReducedMotion()
  let raf = 0
  let last = 0
  let width = 0
  let height = 0

  function layout() {
    const box = canvas.getBoundingClientRect()
    origin.left = box.left
    origin.top = box.top
    width = box.width
    height = box.height

    if (width < 1 || height < 1) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const pxW = Math.round(width * dpr)
    const pxH = Math.round(height * dpr)

    if (canvas.width !== pxW || canvas.height !== pxH) {
      canvas.width = pxW
      canvas.height = pxH
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const cols = Math.ceil(width / GAP) + 1
    const rows = Math.ceil(height / GAP) + 1
    const count = cols * rows

    if (dots.length > count) dots.length = count

    for (let i = dots.length; i < count; i++) dots.push({ hx: 0, hy: 0, x: 0, y: 0, ring: 0 })

    const ox = (width - (cols - 1) * GAP) / 2
    const oy = (height - (rows - 1) * GAP) / 2

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const dot = dots[row * cols + col]

        if (!dot) continue
        const hx = ox + col * GAP
        const hy = oy + row * GAP
        dot.hx = hx
        dot.hy = hy
        dot.x = hx
        dot.y = hy
        dot.ring = 0
      }
    }

    draw()
  }

  function draw() {
    ctx.clearRect(0, 0, width, height)
    ctx.fillStyle = color
    ctx.strokeStyle = color
    ctx.lineWidth = 1.2
    ctx.beginPath()

    for (const dot of dots) {
      if (dot.ring > 0.04) continue
      ctx.moveTo(dot.x + RADIUS, dot.y)
      ctx.arc(dot.x, dot.y, RADIUS, 0, TAU)
    }

    ctx.globalAlpha = 0.78
    ctx.fill()

    for (const dot of dots) {
      if (dot.ring <= 0.04) continue
      const radius = RADIUS + dot.ring * 5.4
      const open = dot.ring <= 0.35 ? 0 : Math.min(1, (dot.ring - 0.35) / 0.4)
      ctx.beginPath()
      ctx.arc(dot.x, dot.y, radius, 0, TAU)
      ctx.globalAlpha = 0.78 * (1 - open)
      ctx.fill()

      if (open === 0) continue
      ctx.globalAlpha = 0.9 * open
      ctx.stroke()
    }

    ctx.globalAlpha = 1
  }

  function frame(now: number) {
    raf = 0

    if (width < 1 || dots.length === 0) return

    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016)
    last = now
    const step = 1 - Math.exp(-dt / EASE)

    if (pointer.active) {
      const box = canvas.getBoundingClientRect()
      origin.left = box.left
      origin.top = box.top
    }

    const px = pointer.x - origin.left
    const py = pointer.y - origin.top
    const pull = pointer.active && !reduced
    let moving = false

    for (const dot of dots) {
      const vx = dot.hx - px
      const vy = dot.hy - py
      const dist = Math.hypot(vx, vy)
      const falloff = pull && dist < REACH ? (1 - dist / REACH) ** 2 : 0
      const mag = dist > 0.001 && falloff > 0 ? (falloff * PUSH) / dist : 0
      const ox = dot.hx + vx * mag - dot.x
      const oy = dot.hy + vy * mag - dot.y
      const oring = falloff - dot.ring
      dot.x += ox * step
      dot.y += oy * step
      dot.ring += oring * step

      if (ox * ox + oy * oy > 0.04 || oring * oring > 0.0001) moving = true
    }

    draw()

    if (!moving) {
      last = 0

      return
    }

    raf = requestAnimationFrame(frame)
  }

  function wake() {
    if (raf || reduced) return
    raf = requestAnimationFrame(frame)
  }

  function onMove(event: PointerEvent) {
    pointer.x = event.clientX
    pointer.y = event.clientY
    pointer.active = true
    wake()
  }

  function release() {
    if (!pointer.active) return
    pointer.active = false
    wake()
  }

  function onTheme() {
    color = readColor(canvas)

    if (raf) return
    draw()
  }

  const resize = new ResizeObserver(layout)
  resize.observe(canvas)
  const theme = new MutationObserver(onTheme)
  theme.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-color-scheme", "data-theme", "class"],
  })

  const stopMotion = observeReducedMotion(() => {
    reduced = prefersReducedMotion()

    if (reduced) {
      cancelAnimationFrame(raf)
      raf = 0
      last = 0

      for (const dot of dots) {
        dot.x = dot.hx
        dot.y = dot.hy
        dot.ring = 0
      }

      draw()

      return
    }

    wake()
  })

  window.addEventListener("pointermove", onMove, { passive: true, capture: true })
  document.documentElement.addEventListener("pointerleave", release)
  window.addEventListener("blur", release)
  layout()

  return () => {
    cancelAnimationFrame(raf)
    resize.disconnect()
    theme.disconnect()
    stopMotion()
    window.removeEventListener("pointermove", onMove, { capture: true })
    document.documentElement.removeEventListener("pointerleave", release)
    window.removeEventListener("blur", release)
  }
}

function readColor(canvas: HTMLCanvasElement) {
  const value = getComputedStyle(canvas).color

  if (value) return value

  return "canvastext"
}
