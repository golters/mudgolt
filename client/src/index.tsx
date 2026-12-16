import React from "react"
import ReactDOM from "react-dom"
import { networkTask } from "./network"
import { Explore } from "./components/explore"
import { SoundProvider } from "./components/SoundContext"
import "./commands"

navigator.storage?.persist().catch(console.error)

const root = document.getElementById("root")!
const exploring = new URL(window.location.href).pathname.startsWith("/explore")

localStorage.volume = localStorage.volume || "0.2"
localStorage.muted = localStorage.muted || "true"

if (exploring) {
  ReactDOM.render(<Explore />, root)
} else {
  // Keep Pixi and the home artwork out of the Explore download.
  import("./components/home").then(({ Home }) => {
    ReactDOM.render(<SoundProvider><Home /></SoundProvider>, root)
  }).catch(console.error)
}

networkTask().catch(console.error)
