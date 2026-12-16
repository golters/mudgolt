import {
  type NetworkEventHandler,
  networkEmitter,
} from "./emitter.ts"
import {
  sendEvent,
  broadcastToRoom,
} from "../index.ts"
import {
  DRAW_EVENT,
  ERROR_EVENT,
  NOTIFICATION_EVENT,
} from "../../../events.ts"
import {
  getRoomById,
  editBaner,
} from "../../services/room.ts"
import {
  takePlayerGolts,
} from "../../services/player.ts"
import {
  GOLT,
  BANNER_FILL,
  BANNER_WIDTH,
  BANNER_HEIGHT,
} from "../../../constants.ts"

const handler: NetworkEventHandler = async (socket, payload: [number, number, string], player) => {
  try {
    const room = await getRoomById(player.roomId)

    if (!Array.isArray(payload)) {
      sendEvent<string>(socket, ERROR_EVENT, "Payload isn't an array")

      return
    }

    const [x, y, char] = payload
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 ||
        x >= BANNER_WIDTH || y >= BANNER_HEIGHT || typeof char !== "string") {
      sendEvent<string>(socket, ERROR_EVENT, "Invalid payload")

      return
    }
    if (Array.from(char).length !== 1) {
      sendEvent<string>(socket, ERROR_EVENT, "You may only draw one character at a time")

      return
    }
    const previous = Array.from(room.banner)[x + BANNER_WIDTH * y] ?? BANNER_FILL
    const cost = previous === BANNER_FILL || previous === char ? 0 : 1
    if(player.golts < cost){
      sendEvent<string>(socket, ERROR_EVENT, `you need ${GOLT}${cost}`)

      return
    }
    await takePlayerGolts(player.id, cost)
    await editBaner(x, y, char, room)
    broadcastToRoom<string>(NOTIFICATION_EVENT, "pop", room.id);
  }catch(error) {
    sendEvent<string>(socket, ERROR_EVENT, error instanceof Error ? error.message : String(error))
    console.error(error)
  }
}

networkEmitter.on(DRAW_EVENT, handler)
