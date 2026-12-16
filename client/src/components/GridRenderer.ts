import type { Glyph } from "../../../@types"
import { ART_ROWS, COLUMNS, gridSize } from "./grid"
import { GridWindow, INPUT_ROW, SIZE } from "./windowManager"
import { stringToGlyphs } from "../utils/glyphs"

const ART = "#171717"
const CHAT = "#050505"
const CYAN = "#0ff"

// Rasterize DOS8 at its native 32px cell size. Cache the split RGB edges
// in the tile itself so static text needs no postprocessing or idle frames.
function tile(char: string, color: string, italic: boolean) {
  const image = document.createElement("canvas")
  image.width = 32
  image.height = 32
  const ctx = image.getContext("2d")!
  ctx.font = (italic ? "italic " : "") + "64px DOS8, monospace"
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  const size = ctx.measureText(char)
  const scale = Math.min(1, 32 / Math.max(size.width, size.actualBoundingBoxAscent + size.actualBoundingBoxDescent))
  ctx.translate(16, 16)
  ctx.scale(scale, scale)
  ctx.fillStyle = color
  ctx.fillText(char, 0, (size.actualBoundingBoxAscent - size.actualBoundingBoxDescent) / 2)
  // Offset red and blue in opposite directions, leaving the green mask centered.
  const pixels = ctx.getImageData(0, 0, 32, 32)
  const src = pixels.data.slice()
  for (let i = 0; i < src.length; i += 4) {
    const red = i % 128 === 124 ? 0 : src[i + 7]
    const green = src[i + 3]
    const blue = i % 128 === 0 ? 0 : src[i - 1]
    const alpha = Math.max(red, green, blue)
    if (!alpha) continue
    pixels.data[i] = red ? src[i + 4] * red / alpha : 0
    pixels.data[i + 1] = src[i + 1] * green / alpha
    pixels.data[i + 2] = blue ? src[i - 2] * blue / alpha : 0
    pixels.data[i + 3] = alpha
  }
  ctx.putImageData(pixels, 0, 0)

  return image
}

export class GridRenderer {
  private ctx: CanvasRenderingContext2D
  private cache = new Map<string, HTMLCanvasElement>()
  private previous: (Glyph | undefined)[] = []
  private width = 0
  private height = 0
  rows = 0

  constructor(canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext("2d", { alpha: false })!
  }

  resize(width: number, height: number) {
    const canvas = this.ctx.canvas
    const ratio = window.devicePixelRatio || 1
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    this.rows = gridSize(width, height).rows
    this.width = canvas.width / COLUMNS
    this.height = canvas.height / this.rows
    this.ctx.imageSmoothingEnabled = false
    this.previous = []
  }

  fontReady() {
    this.cache.clear()
    this.previous = []
  }

  private cell(x: number, y: number, glyph?: Glyph) {
    const index = y * COLUMNS + x
    const previous = this.previous[index]
    if (index < this.previous.length && previous === glyph) return
    this.previous[index] = glyph
    if (previous && glyph && previous.char === glyph.char && previous.color === glyph.color
      && previous.backColor === glyph.backColor && previous.effect === glyph.effect
      && previous.diacritics === glyph.diacritics) return
    const ctx = this.ctx
    const bg = glyph?.backColor || (y < ART_ROWS ? ART : CHAT)
    const fg = glyph?.color || "#fff"
    const char = (glyph?.char ?? " ") + (glyph?.diacritics?.join("") || "")
    const left = Math.round(x * this.width)
    const top = Math.round(y * this.height)
    const w = Math.round((x + 1) * this.width) - left
    const h = Math.round((y + 1) * this.height) - top
    ctx.fillStyle = y < ART_ROWS ? ART : CHAT
    if (glyph?.backColor) ctx.fillStyle = bg
    ctx.fillRect(left, top, w, h)
    if (char === " ") return
    const key = [char, fg, glyph?.effect === "italic"].join("\0")
    let image = this.cache.get(key)
    if (!image) {
      if (this.cache.size >= 1024) this.cache.clear()
      image = tile(char, fg, glyph?.effect === "italic")
      this.cache.set(key, image)
    }
    ctx.drawImage(image, left, top, w, h)
  }

  draw(art: Glyph[][], chat: Glyph[][], input: Glyph[], hover: number, brush: string,
    windows: GridWindow[], active: GridWindow | undefined, now: number) {
    const overlay = new Map<number, Glyph>()
    if (hover >= 0) overlay.set(hover, {
      char: brush,
      color: "#ff0",
    })
    let animating = false
    for (const panel of windows) {
      const { start, end, delays } = panel.animation
      if (now < end) animating = true
      const text = stringToGlyphs(panel.text).slice(-SIZE)
      panel.cells.forEach((value, index) => {
        if ((now - start >= delays[index]) === panel.closing) return
        const x = index % SIZE
        const y = Math.floor(index / SIZE)
        const field = y === INPUT_ROW
        overlay.set((panel.y + y) * COLUMNS + panel.x + x, {
          char: field ? text[x]?.char ?? " " : value,
          color: field ? CYAN : panel.color,
          backColor: field && panel === active ? CHAT : panel.background,
        })
      })
    }
    const startChat = this.rows - 1 - chat.length
    for (let y = 0; y < this.rows; y++) {
      const line = y < ART_ROWS ? art[y] : y === this.rows - 1 ? input : chat[y - startChat]
      for (let x = 0; x < COLUMNS; x++) {
        this.cell(x, y, overlay.get(y * COLUMNS + x) ?? line?.[x])
      }
    }

    return animating
  }
}
