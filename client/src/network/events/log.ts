import {
  networkEmitter, NetworkEventHandler,
} from "./emitter"
import {
  LOG_EVENT,
} from "../../../../events"
import {
  pushToLog,
} from "../../components/Terminal"

const handler: NetworkEventHandler = (message: string) => {
  pushToLog(String(message).replace(/<br\s*\/?>/gi, "\n").replace(/<\/?(?:u|code|small)>/gi, ""))
}

networkEmitter.on(LOG_EVENT, handler)
