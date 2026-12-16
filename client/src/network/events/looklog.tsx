import type { Look } from "../../../../@types"
import { itemRarity } from "../../../../constants"
import { LOOK_LOG_EVENT } from "../../../../events"
import { pushToLog } from "../../components/Terminal"
import { stringToGlyphs } from "../../utils/glyphs"
import { networkEmitter } from "./emitter"

networkEmitter.on(LOOK_LOG_EVENT, ({ bio, users, items, doors, event }: Look) => {
  const names = users.map(name => `[${name}]`).join(",")
  const floor = items.length ? [
    ...stringToGlyphs("on the floor is:\n"),
    ...items.flatMap((item, i) => {
      const rarity = itemRarity.find(r => String(r.num) === item.rarity)
      return stringToGlyphs((i ? "," : "") + item.name).map(g => ({
        ...g, color: rarity?.col, backColor: rarity?.back,
      }))
    }),
  ] : stringToGlyphs("the floor is bare")
  const exits = doors.length ? "the exits are:\n" + doors.map(door => door.name).join(",") : "there are no exits"
  pushToLog([
    ...stringToGlyphs(`${bio || ""}\nYou see:\n${names}\n`),
    ...floor,
    ...stringToGlyphs("\n" + exits + (event ? "\n" + event : "")),
  ])
})
