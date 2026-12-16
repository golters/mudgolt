import { test } from "node:test"
import assert from "node:assert/strict"
import { ART_ROWS, COLUMNS, artRows, gridSize } from "../client/src/components/grid.ts"
import { BANNER_FILL, BANNER_WIDTH } from "../constants.ts"

test("full canvas with room, chat and input in desktop, phone and landscape views", () => {
  for (const [width, height] of [[1152, 720], [390, 844], [844, 190]]) {
    const { rows, cellWidth, cellHeight } = gridSize(width, height)
    assert.equal(cellWidth * 64, width)
    assert.ok(Math.abs(cellHeight * rows - height) < 0.001)
    assert.ok(rows >= ART_ROWS + 4)
  }
})

test("visible art and color coordinates use the storage stride, including astral characters", () => {
  const banner = Array(96 * 22).fill(BANNER_FILL)
  const colors = banner.slice()
  banner[0] = "🐻"
  banner[64] = "x"
  banner[96] = "A"
  const corner = 17 * BANNER_WIDTH + 63
  banner[corner] = "Z"
  colors[corner] = "red"
  const rows = artRows(banner.join(""), colors.join(","))
  assert.equal(rows.length, 18)
  assert.equal(rows[0].length, 64)
  assert.equal(rows[0][0].char, "🐻")
  assert.equal(rows[1][0].char, "A")
  assert.equal(rows[17][63].char, "Z")
  assert.equal(rows[17][63].color, "red")
})

test("short and empty banners fill missing rows without changing existing cells", () => {
  for (const banner of ["", "X".repeat(96 * 16)]) {
    const rows = artRows(banner)
    assert.equal(rows[15][COLUMNS - 1].char, banner ? "X" : BANNER_FILL)
    assert.equal(rows[16][0].char, BANNER_FILL)
    assert.equal(rows[17][COLUMNS - 1].char, BANNER_FILL)
  }
})
