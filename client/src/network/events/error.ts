import {
  networkEmitter, NetworkEventHandler, 
} from "./emitter"
import {
  ERROR_EVENT,
} from "../../../../events"
import {
  pushErrorToLog, 
} from "../../components/Terminal"

const handler: NetworkEventHandler = (message: string) => {
  pushErrorToLog(message)
}

networkEmitter.on(ERROR_EVENT, handler)
