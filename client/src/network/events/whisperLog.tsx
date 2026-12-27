import { ChatTimestamp } from "../../components/ChatTimestamp"
import {
  networkEmitter, NetworkEventHandler, 
} from "./emitter"
import {
  WHISPER_LOG_EVENT,
} from "../../../../events"
import {
  Chat,
} from "../../../../@types"
import {
  Markdown, 
} from "../../components/Markdown"
import { pushToLog } from "../../components/Terminal"
import React from "react"

const handler: NetworkEventHandler = ({ player, message, date, recipiant}: Chat) => {
  const matches = message.matchAll(/\b(https?:\/\/\S*?\.(?:png|jpe?g|gif)(?:\?(?:(?:(?:[\w_-]+=[\w_-]+)(?:&[\w_-]+=[\w_-]+)*)|(?:[\w_-]+)))?)\b/g)

  const embeds: JSX.Element[] = [...matches].map(match => {
    return <img src={match[1]} />
  })

    if(!recipiant){
      return
    }

  pushToLog(
    <span className="chat-message">
      <ChatTimestamp date={date} />
      <span className="username">[{player.username}]{`>`}[{recipiant.username}] </span>
      <Markdown string={message} />
      {embeds}
    </span>
  )
}

networkEmitter.on(WHISPER_LOG_EVENT, handler)
