import { BANNER_WIDTH, BANNER_FILL } from "../../../constants.ts"
import type { Glyph } from "../../../@types/Glyph.ts"

export const COLUMNS = 64
export const ART_ROWS = 18

export function gridSize(width: number, height: number) {
  // Keep room for chat and the input even in landscape with a keyboard open.
  const rows = Math.max(ART_ROWS + 4, Math.round(height * COLUMNS / width))

  return {
    rows,
    cellWidth: width / COLUMNS,
    cellHeight: height / rows,
  }
}

export function artRows(banner: string, foreground?: string, background?: string): Glyph[][] {
  // The server addresses saved art by code point at a 96-cell stride.
  // Use the same (x,y) for display, colors and pointer writes.
  const chars = Array.from(banner)
  const fg = foreground?.split(",")
  const bg = background?.split(",")
  const color = (value?: string) => value && value !== BANNER_FILL ? value : undefined

  return Array.from({ length: ART_ROWS }, (_, y) =>
    Array.from({ length: COLUMNS }, (_, x) => {
      const index = y * BANNER_WIDTH + x

      return {
        char: chars[index] ?? BANNER_FILL,
        color: color(fg?.[index]),
        backColor: color(bg?.[index]),
      }
    }))
}
