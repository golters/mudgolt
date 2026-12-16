import { commandEmitter } from "../commands/emitter"
import { INPUT_EVENT } from "../../../events"
import "./glyphWindows.css"
import { AVATAR_WIDTH } from "../../../constants"

let portraitIcon: string | undefined
export const setWindowPortrait = (icon?: string) => { portraitIcon = icon }

let front = 1000
const openWindows = new Set<HTMLDialogElement>()

export function closeAllGlyphWindows() {
  for (const dialog of openWindows) dialog.dispatchEvent(new Event("dispose"))
}

// Native input preserves IME, paste and accessibility without a second renderer.
export function buildWindow(cols = 30, rows = 10, npcIcon = portraitIcon) {
  const dialog = document.createElement("dialog")
  dialog.className = "glyph-window"
  dialog.setAttribute("aria-label", "Create item")
  dialog.style.width = `${Math.max(20, Math.min(cols, 60))}ch`
  dialog.style.minHeight = `${Math.max(6, Math.min(rows, 24))}em`
  dialog.dataset.transition = String(Math.floor(Math.random() * 13))
  const title = document.createElement("header")
  title.textContent = "Create item · Drag me "
  const close = document.createElement("button")
  close.type = "button"
  close.textContent = "×"
  close.setAttribute("aria-label", "Close create item window")
  title.append(close)
  const form = document.createElement("form")
  const label = document.createElement("label")
  label.textContent = "Item name "
  const input = document.createElement("input")
  input.required = true
  input.pattern = "\\S+"
  input.title = "Use a single name without spaces, such as blue_hat"
  input.autocomplete = "off"
  label.append(input)
  const submit = document.createElement("button")
  submit.textContent = "Create"
  const description = document.createElement("p")
  description.textContent = "Creates a blank item. The usual item and name costs apply."
  form.append(description, label, submit)
  if (npcIcon) {
    const portrait = document.createElement("pre")
    portrait.textContent = Array.from(npcIcon).map((char, i) => (i && i % AVATAR_WIDTH === 0 ? "\n" : "") + char).join("")
    portrait.setAttribute("aria-label", "NPC portrait")
    form.prepend(portrait)
  }
  dialog.append(title, form)
  document.body.append(dialog)
  openWindows.add(dialog)
  let disposed = false
  let closeTimer: ReturnType<typeof setTimeout> | undefined
  const dispose = () => {
    if (disposed) return
    disposed = true
    clearTimeout(closeTimer)
    for (const animation of dialog.getAnimations()) animation.cancel()
    openWindows.delete(dialog)
    dialog.remove()
  }
  const closeWindow = () => {
    if (disposed || dialog.dataset.closing) return
    dialog.dataset.closing = "true"
    const animation = dialog.animate([{ opacity: 1 }, { opacity: 0, transform: "scale(.95)" }], {
      duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 120,
    })
    animation.finished.then(dispose, dispose)
    closeTimer = setTimeout(dispose, 200)
  }
  dialog.addEventListener("dispose", dispose, { once: true })
  dialog.addEventListener("cancel", event => { event.preventDefault(); closeWindow() })
  dialog.addEventListener("keydown", event => { if (event.key === "Escape") closeWindow() })
  close.onclick = closeWindow
  dialog.addEventListener("pointerdown", () => { dialog.style.zIndex = String(++front) })
  let drag: { x: number, y: number, left: number, top: number } | undefined
  title.addEventListener("pointerdown", event => {
    if (event.button !== 0 || event.target === close) return
    const rect = dialog.getBoundingClientRect()
    drag = { x: event.clientX, y: event.clientY, left: rect.left, top: rect.top }
    title.setPointerCapture(event.pointerId)
    event.preventDefault()
  })
  title.addEventListener("pointermove", event => {
    if (!drag) return
    dialog.style.margin = "0"
    dialog.style.left = `${Math.max(0, Math.min(innerWidth - dialog.offsetWidth, drag.left + event.clientX - drag.x))}px`
    dialog.style.top = `${Math.max(0, Math.min(innerHeight - title.offsetHeight, drag.top + event.clientY - drag.y))}px`
  })
  title.addEventListener("pointerup", () => { drag = undefined })
  title.addEventListener("lostpointercapture", () => { drag = undefined })
  form.onsubmit = event => {
    event.preventDefault()
    const name = input.value.trim()
    if (!name) return
    commandEmitter.emit(INPUT_EVENT, `/makeitem ${name}`)
    closeWindow()
  }
  dialog.style.zIndex = String(++front)
  dialog.show()
  input.focus()
  return { element: dialog, close: closeWindow }
}
