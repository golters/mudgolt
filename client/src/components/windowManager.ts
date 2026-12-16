import { AVATAR_WIDTH, AVATAR_HEIGHT } from "../../../constants"
import { WINDOW_EVENT } from "../../../events"
import { commandEmitter } from "../commands/emitter"
import { stringToGlyphs } from "../utils/glyphs"

export const SIZE = 10
export const INPUT_ROW = SIZE - AVATAR_HEIGHT

export function buildWindow() {
  commandEmitter.emit(WINDOW_EVENT)
}

// The designer's cell wipes, evaluated on a single animation clock.
function transition() {
  const style = Math.floor(Math.random() * 13)
  const delays = Array.from({ length: SIZE * SIZE }, (_, i) => {
    const x = i % SIZE
    const y = Math.floor(i / SIZE)
    const dx = x - (SIZE - 1) / 2
    const dy = y - (SIZE - 1) / 2
    const distance = Math.hypot(dx, dy)
    const angle = Math.atan2(dy, dx)
    const u = 2 * dx / SIZE
    const v = 2 * dy / SIZE
    switch (style) {
      case 0: return 10 * distance + Math.random()
      case 1: return 10 * x
      case 2: return 10 * (SIZE - 1 - x)
      case 3: return 10 * y
      case 4: return 10 * (SIZE - 1 - y)
      case 5: return 10 * (x + y)
      case 6: return 10 * distance
      case 7: return 10 * (distance + Math.sin(angle * 5))
      case 8: return 1000 * Math.abs((u*u + v*v - 1) ** 3 - u*u*v**3)
      case 9: return Math.random() * SIZE * SIZE * 5
      case 10: return 10 * (x + y) + ((x + y) % 2) * 200
      case 11: return 10 * (distance * 2 + angle * 10)
      default: return 5 * Math.random()
    }
  })
  const start = performance.now()
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) delays.fill(0)

  return {
    start,
    delays,
    end: start + Math.max(...delays),
  }
}

export class GridWindow {
  x = 0
  y = 0
  text = ""
  closing = false
  animation = transition()
  readonly background = `hsl(${Math.random() * 360}, 65%, 20%)`
  readonly color = `hsl(${Math.random() * 360}, 90%, 82%)`
  readonly cells: string[]

  constructor(icon?: string) {
    const portrait = stringToGlyphs(icon || "")
    this.cells = Array.from({ length: SIZE * SIZE }, (_, index) => {
      const x = index % SIZE
      const y = Math.floor(index / SIZE)
      if (!y) return "Drag Me  X"[x]
      if (y === INPUT_ROW) return " "
      if (y < INPUT_ROW) return portrait[y * AVATAR_WIDTH + x]?.char ?? "@"

      return "@"
    })
  }

  close() {
    this.closing = true
    this.animation = transition()
  }

  contains(x: number, y: number) {
    return x >= this.x && y >= this.y && x < this.x + SIZE && y < this.y + SIZE
  }
}
