import { test } from "node:test"
import assert from "node:assert/strict"
import { stringToGlyphs, wrapGlyphs } from "../client/src/utils/glyphs.ts"

test("emoji sequences and combining marks stay in one cell", () => {
  assert.equal(stringToGlyphs("👩‍💻e\u0301🇦🇺").length, 3)
  assert.equal(stringToGlyphs("").length, 0)
})
test("wrapping preserves styling and handles short histories/newlines", () => {
  const styled = { char: "A", color: "red" }
  assert.deepEqual(wrapGlyphs([styled], 64), [[styled]])
  assert.deepEqual(wrapGlyphs(stringToGlyphs("ab\ncd"), 2).map(row => row.map(g => g.char).join("")), ["ab", "cd"])
  assert.deepEqual(wrapGlyphs([], 64), [[]])
  assert.throws(() => wrapGlyphs([], 0), RangeError)
})
