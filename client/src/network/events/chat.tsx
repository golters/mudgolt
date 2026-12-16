import type { Chat, Glyph } from "../../../../@types"
import {
  CHAT_EVENT, COMMAND_LOG_EVENT, WHISPER_LOG_EVENT, CAMPAIGN_LOG_EVENT, SERVER_LOG_EVENT,
} from "../../../../events"
import { networkEmitter } from "./emitter"
import { pushToLog } from "../../components/Terminal"
import { stringToGlyphs } from "../../utils/glyphs"

const time = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" })
const italic = { effect: "italic", color: "rgba(255,255,255,0.7)" }

function messageGlyphs(text: string, style: Partial<Glyph> = {}) {
  const glyphs = stringToGlyphs(text).map(g => ({ ...g, ...style }))
  for (const [url] of text.matchAll(/\bhttps?:\/\/\S+?\.(?:png|jpe?g|gif)\b(?:\?\S*)?/gi)) {
    glyphs.push({ char: "🖼", effect: "image:" + url })
  }
  return glyphs
}

function chatLine({ player, message, date, recipiant }: Chat, command = false) {
  const when = new Date(date)
  const day = Date.now() - date < 86400000 ? "" : when.toLocaleDateString() + " "
  const stamp = stringToGlyphs(`[${day}${time.format(when)}] `).map(g => ({ ...g, effect: "date" }))
  const name = player?.username ?? "???"
  if (command) {
    pushToLog([...stamp, ...messageGlyphs(name + " " + message, italic)])
    return
  }
  const names = recipiant ? `[${name}]>[${recipiant.username}] ` : `[${name}] `
  pushToLog([...stamp, ...stringToGlyphs(names).map(g => ({ ...g, effect: "username" })), ...messageGlyphs(message)])
}

networkEmitter.on(CHAT_EVENT, chat => chatLine(chat))
networkEmitter.on(WHISPER_LOG_EVENT, chat => chatLine(chat))
networkEmitter.on(COMMAND_LOG_EVENT, chat => chatLine(chat, true))
networkEmitter.on(SERVER_LOG_EVENT, text => pushToLog(messageGlyphs(text, italic)))
networkEmitter.on(CAMPAIGN_LOG_EVENT, text => pushToLog(messageGlyphs(text, {
  backColor: Math.random() < 0.5 ? "red" : "blue",
})))
