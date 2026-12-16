import type { Glyph } from "../../../@types/Glyph"
import { GlyphText } from "./GlyphText"
import React, { useEffect, useRef, useState } from "react"
import { MESSAGE_MAX_LENGTH } from '../../../constants'
import {
  INPUT_EVENT, LOG_EVENT, 
} from "../../../events"
import {
  commandEmitter, 
} from "../commands/emitter"
import {
  Markdown, 
} from "./Markdown"
import "./Terminal.css"

const logs: (JSX.Element | string | Glyph[] | Glyph)[] = []

export const pushToLog = (...elements: (JSX.Element | string | Glyph[] | Glyph)[]) => {
  logs.push(...elements)
  if (logs.length > 500) logs.splice(0, logs.length - 500)

  commandEmitter.emit(LOG_EVENT)
}

export const pushErrorToLog = (...elements: (JSX.Element | string | Glyph[] | Glyph)[]) => {
  logs.push(...elements.map(error => <span className="error-message">{Array.isArray(error) ? <GlyphText glyphs={error} /> : typeof error === "object" && "char" in error ? <GlyphText glyphs={[error]} /> : error}</span>))
  if (logs.length > 500) logs.splice(0, logs.length - 500)

  commandEmitter.emit(LOG_EVENT)
}

let hasScrolled = false

let Input: ReturnType<typeof React.memo> | null = null

export const Terminal: React.FC = () => {
  const container = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLDivElement>(null)

  const [logsState, setLogsState] = useState<(JSX.Element | string | Glyph[] | Glyph)[]>(logs)
  const [textLength, setTextLength] = useState(0)

  const scrollToBottom = () => {
    container.current?.scrollTo(0, container.current.scrollHeight)
  }

  const scrollToBottomIfActive = () => {
    if (!hasScrolled) {
      requestAnimationFrame(() => {
        scrollToBottom()
      })
    }
  }

  const submit = () => {
    if (!input.current || input.current.innerText.trim() === "") return

    commandEmitter.emit(INPUT_EVENT, input.current.innerText)

    input.current.innerText = ""
    setTextLength(0)

    requestAnimationFrame(() => {
      scrollToBottom()
    })
  }

  useEffect(() => {
    /**
     * Never rerender component with memo
     */
    Input = React.memo(() => (
      <div
        contentEditable="true"
        spellCheck="false"
        ref={input}
    
        onInput={() => {
          scrollToBottom()

          setTimeout(() => {
            let value = input.current?.innerText || ""

            if (value.charCodeAt(value.length - 1) === 10) {
              value = value.slice(0, value.length - 1)
            }

            setTextLength(value.length)
          })
        }}
    
        // disable rich pastes
        onPaste={event => {
          event.preventDefault()

          const text = event.clipboardData.getData("text/plain")

          document.execCommand("insertText", false, text)
        }}
    
        onKeyDown={event => {
          switch (event.key) {
            case "Enter": {
              if (!event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault()
      
                submit()
              }
      
              break
            }
          }
        }}
      />
    ))

    const updateLogs = () => {
      setLogsState([...logs])
  
      scrollToBottomIfActive()
    }
    commandEmitter.on(LOG_EVENT, updateLogs)

    const onApplicationFocused = (event: MouseEvent | TouchEvent) => {
      if (
        ["HTML", "BODY"].includes((event.target as HTMLElement).nodeName) || 
        (event.target as HTMLElement).id === container.current?.id
      ) {
        input.current?.focus()
      }
    }

    window.addEventListener("resize", scrollToBottomIfActive)
    window.addEventListener("click", onApplicationFocused)
    window.addEventListener("touchstart", onApplicationFocused)
    return () => {
      commandEmitter.off(LOG_EVENT, updateLogs)
      window.removeEventListener("resize", scrollToBottomIfActive)
      window.removeEventListener("click", onApplicationFocused)
      window.removeEventListener("touchstart", onApplicationFocused)
    }
  }, [])

  useEffect(() => {
    input.current?.focus()
  }, [input])

  return (
    <main
      id="terminal"
      ref={container}

      onScroll={() => {
        const { height } = container.current!.getBoundingClientRect()
    
        hasScrolled = container.current!.scrollTop + 10 < container.current!.scrollHeight - height;
      }}
    >
      {logsState.map((log, key) => {
        if (typeof log === "string") {
          return <Markdown key={key} string={log} allowHtml />
        } else {
          return <span key={key}>{Array.isArray(log) ? <GlyphText glyphs={log} /> : "char" in log ? <GlyphText glyphs={[log]} /> : log}</span>
        }
      })}

      <span id="terminal-input-container">
        <small className={`char-limit ${textLength > MESSAGE_MAX_LENGTH ? 'invalid' : ''}`}>
          {String(textLength)}/{MESSAGE_MAX_LENGTH}
        </small>
        <span>&gt;</span> {Input ? <Input /> : null}
      </span>
    </main>
  )
}
