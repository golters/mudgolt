import React, { useLayoutEffect, useRef } from "react"
import type { Glyph, Npc, Room } from "../../../@types"
import {
  BANNER_UPDATE_EVENT, CHANGE_MUSIC_EVENT, CLICK_EVENT, COMPOSE_EVENT, DRAW_EVENT,
  GAME_UPDATE_EVENT, INPUT_EVENT, LOG_EVENT, MUSIC_UPDATE_EVENT, NPC_UPDATE_EVENT,
  ROOM_UPDATE_EVENT, TOOLBAR_UPDATE_EVENT, WINDOW_EVENT,
} from "../../../events"
import { commandEmitter } from "../commands/emitter"
import { sendEvent } from "../network"
import { networkEmitter } from "../network/events"
import { store } from "../store"
import { bannerT, brush, setBrush } from "../store/banner"
import { stringToGlyphs } from "../utils/glyphs"
import { historyRows, pushErrorToLog } from "./Terminal"
import { GridRenderer } from "./GridRenderer"
import { ART_ROWS, COLUMNS, artRows } from "./grid"
import { GridWindow, INPUT_ROW, SIZE } from "./windowManager"
import "./Header.css"

function mountGrid(canvas: HTMLCanvasElement, input: HTMLInputElement, log: HTMLElement) {
  const renderer = new GridRenderer(canvas)
  const listeners = new AbortController()
  const { signal } = listeners
  let room: Room | undefined
  let art: Glyph[][] = []
  let portrait: string | undefined
  let panels: GridWindow[] = []
  let active: GridWindow | undefined
  let drag: { panel: GridWindow, x: number, y: number } | undefined
  let scroll: { start: number, offset: number, moved: boolean } | undefined
  let draft = ""
  let hover = -1
  let offset = 0
  let frame = 0
  let inputRow: Glyph[] = []
  let logDirty = true

  function render(now: number) {
    frame = 0
    panels = panels.filter(p => !p.closing || p.animation.end > now)
    const count = renderer.rows - ART_ROWS - 1
    offset = Math.max(0, Math.min(offset, historyRows.length - count))
    const end = historyRows.length - offset
    const chat = historyRows.slice(Math.max(0, end - count), end)
    if (logDirty) {
      log.textContent = chat.map(row => row.map(g => g.char).join("")).join("\n")
      logDirty = false
    }
    if (renderer.draw(art, chat, inputRow, hover, brush, panels, active, now)) schedule()
  }

  function schedule() {
    if (!frame && !signal.aborted) frame = requestAnimationFrame(render)
  }

  function resize() {
    const viewport = window.visualViewport
    const height = Math.round(viewport?.height || innerHeight)
    canvas.style.height = height + "px"
    renderer.resize(canvas.clientWidth, height)
    logDirty = true
    for (const panel of panels) panel.y = Math.min(panel.y, renderer.rows - SIZE)
    hover = -1
    schedule()
  }

  function updateArt() {
    const alt = bannerT === "music" ? store.music : bannerT === "game" ? store.game : null
    if (room) art = alt ? artRows(alt.banner) : artRows(room.banner, room.primeColor, room.backColor)
    schedule()
  }

  function updateRoom(next: Room) {
    const changed = room?.id !== next.id
    room = next
    updateArt()
    if (changed) {
      sendEvent(CHANGE_MUSIC_EVENT, next.id)
      sendEvent(TOOLBAR_UPDATE_EVENT, next.id)
    }
  }

  function updateLog() {
    logDirty = true
    schedule()
  }

  function edit() {
    if (active) active.text = input.value
    else {
      draft = input.value
      inputRow = stringToGlyphs(draft).slice(-COLUMNS).map(g => ({ ...g, color: "#0ff" }))
    }
    schedule()
  }

  function focus(panel?: GridWindow) {
    active = panel
    input.value = panel ? panel.text : draft
    input.setAttribute("aria-label", panel ? "Item name" : "Chat or command")
    input.focus({ preventScroll: true })
    schedule()
  }

  function openPanel() {
    const panel = new GridWindow(portrait)
    panels.push(panel)
    hover = -1
    focus(panel)
  }

  function closePanel(panel: GridWindow) {
    panel.close()
    if (active === panel) focus()
    schedule()
  }

  function keydown(event: KeyboardEvent) {
    if (event.isComposing || event.keyCode === 229) return
    if (event.key === "Escape") {
      const panel = active || panels.slice().reverse().find(p => !p.closing)
      if (panel) closePanel(panel)
    } else if (event.key === "Enter") {
      event.preventDefault()
      const text = input.value.trim()
      if (!text || event.repeat) return
      if (active && /\s/.test(text)) {
        pushErrorToLog("Syntax: makeitem [item name]")
        return
      }
      const message = active ? "/makeitem " + text : text
      if (active) closePanel(active)
      else {
        input.value = ""
        edit()
      }
      offset = 0
      commandEmitter.emit(INPUT_EVENT, message)
    } else if (event.key === "PageUp" || event.key === "PageDown") {
      event.preventDefault()
      offset += (event.key === "PageUp" ? 1 : -1) * (renderer.rows - ART_ROWS - 1)
      updateLog()
    } else if (document.activeElement !== input && event.key.length === 1 && !event.metaKey && !event.ctrlKey) {
      input.focus({ preventScroll: true })
    }
  }

  function hit(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect()
    const x = Math.floor((event.clientX - rect.left) * COLUMNS / rect.width)
    const y = Math.floor((event.clientY - rect.top) * renderer.rows / rect.height)
    const panel = panels.slice().reverse().find(p => p.contains(x, y))
    return { x, y, panel }
  }

  function pointerDown(event: PointerEvent) {
    if (!event.isPrimary) return
    event.preventDefault()
    const { x, y, panel } = hit(event)
    hover = -1
    schedule()
    if (panel) {
      if (panel.closing) return
      panels.splice(panels.indexOf(panel), 1)
      panels.push(panel)
      const dx = x - panel.x
      const dy = y - panel.y
      if (!dy && dx === SIZE - 1) closePanel(panel)
      else if (dy === INPUT_ROW) focus(panel)
      else if (!dx || !dy || dx === SIZE - 1 || dy === SIZE - 1) {
        canvas.setPointerCapture(event.pointerId)
        drag = { panel, x: dx, y: dy }
      }
      return
    }
    if (y >= ART_ROWS) {
      if (event.pointerType === "touch") {
        canvas.setPointerCapture(event.pointerId)
        scroll = { start: y, offset, moved: false }
      } else focus()
      return
    }
    if (!room || !art[y]?.[x]) return
    if (event.button === 2) setBrush(art[y][x].char)
    else if (event.button === 0) {
      if (bannerT === "game" && store.game) sendEvent(CLICK_EVENT, [x, y])
      else if (bannerT === "music" && store.music) sendEvent(COMPOSE_EVENT, [x, y, brush])
      else sendEvent(DRAW_EVENT, [x, y, brush])
    }
  }

  function pointerMove(event: PointerEvent) {
    if (!event.isPrimary) return
    const { x, y, panel } = hit(event)
    if (scroll) {
      if (Math.abs(y - scroll.start) > 1) scroll.moved = true
      if (scroll.moved) {
        offset = scroll.offset + y - scroll.start
        updateLog()
      }
      return
    } else if (drag) {
      drag.panel.x = Math.max(0, Math.min(COLUMNS - SIZE, x - drag.x))
      drag.panel.y = Math.max(0, Math.min(renderer.rows - SIZE, y - drag.y))
    } else {
      const next = !panel && y < ART_ROWS && event.pointerType !== "touch" ? y * COLUMNS + x : -1
      if (next === hover) return
      hover = next
    }
    schedule()
  }

  const updatePortrait = (npcs: Npc[]) => { portrait = npcs[0]?.icon }
  networkEmitter.on(ROOM_UPDATE_EVENT, updateRoom)
  networkEmitter.on(NPC_UPDATE_EVENT, updatePortrait)
  networkEmitter.on(WINDOW_EVENT, openPanel)
  const changes = [BANNER_UPDATE_EVENT, GAME_UPDATE_EVENT, MUSIC_UPDATE_EVENT]
  for (const code of changes) networkEmitter.on(code, updateArt)
  commandEmitter.on(WINDOW_EVENT, openPanel)
  commandEmitter.on(LOG_EVENT, updateLog)

  window.addEventListener("resize", resize, { signal })
  window.visualViewport?.addEventListener("resize", resize, { signal })
  window.addEventListener("keydown", keydown, { signal })
  input.addEventListener("input", edit, { signal })
  canvas.addEventListener("pointerdown", pointerDown, { signal })
  canvas.addEventListener("pointermove", pointerMove, { signal })
  canvas.addEventListener("pointerleave", () => { hover = -1; schedule() }, { signal })
  canvas.addEventListener("pointerup", event => {
    if (event.isPrimary && scroll && !scroll.moved) focus()
  }, { signal })
  canvas.addEventListener("lostpointercapture", event => {
    if (event.isPrimary) {
      drag = undefined
      scroll = undefined
    }
  }, { signal })
  canvas.addEventListener("contextmenu", event => event.preventDefault(), { signal })
  canvas.addEventListener("wheel", event => {
    offset += Math.sign(event.deltaY) * 3
    updateLog()
  }, { signal })
  resize()
  updateLog()
  if (!matchMedia("(pointer: coarse)").matches) focus()
  document.fonts.load("64px DOS8").then(() => {
    renderer.fontReady()
    schedule()
  })
  return () => {
    listeners.abort()
    cancelAnimationFrame(frame)
    networkEmitter.off(ROOM_UPDATE_EVENT, updateRoom)
    networkEmitter.off(NPC_UPDATE_EVENT, updatePortrait)
    networkEmitter.off(WINDOW_EVENT, openPanel)
    for (const code of changes) networkEmitter.off(code, updateArt)
    commandEmitter.off(WINDOW_EVENT, openPanel)
    commandEmitter.off(LOG_EVENT, updateLog)
  }
}

export function Header() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const log = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => mountGrid(canvas.current!, input.current!, log.current!), [])
  return <>
    <canvas ref={canvas} id="explore-grid" aria-label="Room art and terminal" />
    <div ref={log} className="grid-access" role="log" />
    <input ref={input} className="grid-access" aria-label="Chat or command"
      autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="send" />
  </>
}
