import { BANNER_HEIGHT, BANNER_WIDTH } from "../../../constants"
import {
  DRAW_EVENT,
} from "../../../events"
import {
  pushErrorToLog,
} from "../components/Terminal"
import {
  sendEvent,
} from "../network"
import {
  CommandModule,
} from "./emitter"


export const Draw: CommandModule = {
  command: "draw",
  syntax: `draw [0-${BANNER_WIDTH - 1}] [0-${BANNER_HEIGHT - 1}] [character]`,
  cost: "1",
  bio: "place a character onto the room banner at those coordinates. this is an old command, just click on the banner to draw, right click to copy characters that are already on the banner",

  callback({ args }) {
    const x = parseInt(args[0])
    const y = parseInt(args[1])
    const character = args[2]

    if (!Number.isInteger(x) || !Number.isInteger(y) || typeof character !== "string") {
      pushErrorToLog(this.syntax)
      
      return
    }

    if (x >= BANNER_WIDTH || y >= BANNER_HEIGHT || x < 0 || y < 0) {
      pushErrorToLog(this.syntax)
      
      return
    }
    
    if (Array.from(character).length !== 1) {
      pushErrorToLog("Single character required")

      return
    }   

    sendEvent(DRAW_EVENT, [x, y, character])
  },

}
