import React from "react"
import type { Glyph } from "../../../@types/Glyph"

// React escapes text and attributes; never interpret glyph metadata as HTML.
export const GlyphText: React.FC<{ glyphs: Glyph[] }> = ({ glyphs }) => <>
  {glyphs.map((glyph, index) => {
    if (glyph.effect?.startsWith("image:")) {
      const url = glyph.effect.slice(6)
      if (/^https?:\/\//i.test(url)) return <img key={index} src={url} alt="Chat attachment" loading="lazy" />
    }
    return <span key={index} style={{
      color: glyph.color,
      backgroundColor: glyph.backColor,
      fontStyle: glyph.effect === "italic" ? "italic" : undefined,
      textShadow: glyph.aberration ? "1px 0 #f08, -1px 0 #0cf" : undefined,
    }} className={glyph.effect === "date" || glyph.effect === "username" ? glyph.effect : undefined}>
      {glyph.char}{glyph.diacritics?.join("")}
    </span>
  })}
</>
