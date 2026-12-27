import React, { createContext, useContext, useEffect, useState } from "react"
import { formatChatTime } from "../utils/chatTime"

export const Today = createContext(new Date())

// Log entries are stored as React elements. One timer updates them all at local midnight.
export const TodayProvider: React.FC = ({ children }) => {
  const [today, setToday] = useState(() => new Date())

  useEffect(() => {
    const midnight = new Date(today)
    midnight.setHours(24, 0, 0, 0)
    const timer = setTimeout(() => setToday(new Date()), midnight.getTime() - Date.now())
    return () => clearTimeout(timer)
  }, [today])

  return <Today.Provider value={today}>{children}</Today.Provider>
}

export const ChatTimestamp = ({ date }: { date: number }) => {
  const timestamp = formatChatTime(date, useContext(Today))
  return <span className="date" title={new Date(date).toLocaleString()}>[{timestamp}] </span>
}
