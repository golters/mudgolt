import { test } from "node:test"
import assert from "node:assert/strict"
import { formatChatTime } from "../client/src/utils/chatTime.ts"

test("messages from today show just the local time", () => {
  const message = new Date(2026, 0, 1, 0, 0)
  const now = new Date(2026, 0, 1, 23, 59)
  const time = message.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
  assert.equal(formatChatTime(message.getTime(), now), time)
})

test("messages across local midnight show the date even minutes apart", () => {
  const message = new Date(2025, 11, 31, 23, 59)
  const now = new Date(2026, 0, 1, 0, 1)
  const time = message.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
  assert.equal(formatChatTime(message.getTime(), now), `${message.toLocaleDateString()} ${time}`)
})
