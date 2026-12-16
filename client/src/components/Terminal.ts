import type { Glyph } from "../../../@types/Glyph"
import { LOG_EVENT } from "../../../events"
import { commandEmitter } from "../commands/emitter"
import { stringToGlyphs, wrapGlyphs } from "../utils/glyphs"
import { COLUMNS } from "./grid"

// Keep wrapped rows, including style information, so scrolling needs no reformatting.
export const historyRows: Glyph[][] = []

export function pushToLog(...messages: (string | Glyph[] | Glyph)[]) {
  for (const message of messages) {
    const glyphs = typeof message === "string" ? stringToGlyphs(message)
      : Array.isArray(message) ? message : [message]
    historyRows.push(...wrapGlyphs(glyphs, COLUMNS))
  }
  if (historyRows.length > 500) historyRows.splice(0, historyRows.length - 500)
  commandEmitter.emit(LOG_EVENT)
}

export function pushErrorToLog(message: string) {
  pushToLog(stringToGlyphs("[ERROR] " + message).map(g => ({
    ...g,
    color: "#ff7878",
  })))
}
