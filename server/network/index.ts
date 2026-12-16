import WebSocket from "ws"
import {
  networkEmitter, 
} from "./events/index.ts"
import querystring from "querystring"
import {
  getRoomById,
} from "../services/room.ts"
import {
  findOrCreatePlayer,
} from "../services/player.ts"
import type {
  Player, Room, 
} from "../../@types/index.ts"
import {
  AUTH_EVENT, ERROR_EVENT, PLAYER_EVENT, ROOM_UPDATE_EVENT, SERVER_LOG_EVENT, NOTIFICATION_EVENT,
} from "../../events.ts"
import {
  createVerify, createPublicKey, 
} from "crypto"

const PORT = Number(process.env.PORT) || 1234

export const server = new WebSocket.Server({
  port: PORT,
})

export const broadcast = <TPayload> (code: string, payload: TPayload) => {
  online.forEach(({ sockets }) => {
    sockets.forEach(socket => sendEvent(socket, code, payload))
  })

  console.log(`[${code}]`, payload)
}

export const broadcastToRoom = <TPayload> (code: string, payload: TPayload, roomId: number) => {
  online.forEach(({ sockets, player }) => {
    if (player.roomId !== roomId) return

    sockets.forEach(socket => sendEvent(socket, code, payload))
  })

  console.log(`[${code}]`, `[ROOM: ${roomId}]`, payload)
}

export const broadcastToUser = <TPayload> (code:string, payload: TPayload, playerName: string) => {
  online.forEach(({ sockets, player }) => {
    if (player.username !== playerName) return

    sockets.forEach(socket => sendEvent(socket, code, payload))
  })

  console.log(`[${code}]`, `[PLAYER: ${playerName}]`, payload)
}

export const sendEvent = <TPayload> (socket: WebSocket, code: string, payload: TPayload) => {
  socket.send(JSON.stringify({
    code,
    payload,
  }))
}

export const online: {
  sockets: Set<WebSocket>
  player: Player
}[] = []

// Allow a reload or a short network interruption without a leave/join pair.
const pendingOffline = new Map<number, ReturnType<typeof setTimeout>>()

server.on("connection", (socket, request) => {
  //console.log("Socket connected to server")

  const publicKey = decodeURIComponent(querystring.parse(request.url!)["/ws?public-key"] as string)
  let player: Player
  let authenticated = false
  const challenge = String(Math.random())

  socket.on("message", async (data: string) => {
    try {
      const { code, payload } = JSON.parse(data) as {
        code: string
        payload: unknown
      }

      if (process.env.NODE_ENV === "development") {
        console.log(`[${code}]`, payload)
      }
  
      if (code === AUTH_EVENT) {
        const verify = createVerify("SHA256")
        verify.update(challenge)
        verify.end()
  
        const signature = payload as string
  
        const pem = createPublicKey(`-----BEGIN PUBLIC KEY-----\n${publicKey}\n-----END PUBLIC KEY-----`)
  
        if (verify.verify(pem, signature, "base64")) {
          const account = await findOrCreatePlayer(publicKey)
          if (socket.readyState !== WebSocket.OPEN) return

          // A reload or second tab can overlap the previous socket. Keep one
          // player for presence, room membership and game updates.
          let entry = online.find(user => user.player.id === account.id)
          const joining = !entry
          if (!entry) {
            entry = {
              sockets: new Set(),
              player: account,
            }
            online.push(entry)
          }
          const pending = pendingOffline.get(account.id)
          if (pending) {
            clearTimeout(pending)
            pendingOffline.delete(account.id)
          }
          entry.sockets.add(socket)
          player = entry.player
          authenticated = true
          const room = await getRoomById(player.roomId) as Room
          sendEvent(socket, PLAYER_EVENT, player)
          sendEvent(socket, ROOM_UPDATE_EVENT, room)

          if (joining && !pending && entry.sockets.size) {
            broadcastToRoom(SERVER_LOG_EVENT, `${player.username} is now online`, player.roomId)
            broadcastToRoom(NOTIFICATION_EVENT, "online", player.roomId)
            broadcastToRoom(SERVER_LOG_EVENT, `${player.username} has joined ${room.name}`, player.roomId)
          }
        } else {
          sendEvent(socket, ERROR_EVENT, "Invalid signature")
        }
      }
  
      if (authenticated) {
        networkEmitter.emit(code as unknown as string, socket, payload, player)
      }
    } catch (error) {
      console.error(error)
    }
  })

  sendEvent(socket, AUTH_EVENT, challenge)

  socket.on("close", () => {
    console.log("Socket disconnected from server")
    const index = online.findIndex(entry => entry.sockets.has(socket))
    if (index < 0) return
    const entry = online[index]
    entry.sockets.delete(socket)
    if (entry.sockets.size) return
    online.splice(index, 1)
    pendingOffline.set(player.id, setTimeout(() => {
      pendingOffline.delete(player.id)
      broadcastToRoom(SERVER_LOG_EVENT, `${player.username} went offline`, player.roomId)
      broadcastToRoom(NOTIFICATION_EVENT, "offline", player.roomId)
    }, 45000))
  })
})

console.log(`WebSocket server started on port ${PORT}`)
