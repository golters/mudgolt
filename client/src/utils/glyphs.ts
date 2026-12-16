import type { Glyph } from "../../../@types/Glyph.ts"

const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" })

export const stringToGlyphs = (text: string): Glyph[] =>
  Array.from(segmenter.segment(text), ({ segment }) => ({ char: segment }))

export function wrapGlyphs(glyphs: Glyph[], width: number): Glyph[][] {
  if (!Number.isInteger(width) || width < 1) throw new RangeError("Invalid glyph width")
  const lines: Glyph[][] = [[]]
  for (const glyph of glyphs) {
    if (glyph.char === "\n" || glyph.char === "\r\n") { lines.push([]); continue }
    if (lines[lines.length - 1].length === width) lines.push([])
    lines[lines.length - 1].push(glyph)
  }
  return lines
}
