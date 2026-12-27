export function formatChatTime(timestamp: number, today: Date): string {
  const date = new Date(timestamp)
  const time = date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
  return date.toDateString() === today.toDateString()
    ? time
    : `${date.toLocaleDateString()} ${time}`
}
