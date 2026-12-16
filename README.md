# mudgolt

## Prerequisites

- Node.js v26.9.0 or newer (`nvm use`)
- npm

## Installation

- `npm install`

## Commands

- `start:server` - Starts the server
- `dev:server` - Starts the server in development mode
- `dev:client` - Starts the client in development mode
- `build:client` - Builds the client for production
- `lint` - Lint the project
- `check` - Type-check the server
- `node_modules/.bin/tsc --noEmit -p client/tsconfig.json` - Type-check the client
- `node --test tests/*.test.ts` - Test glyphs and grid layout

The server runs TypeScript directly with Node. Development uses `node --watch`.
Run server commands from the repository root. The server opens `./db/store.db` in place with `node:sqlite`. Its async service API wraps synchronous database operations that can block the event loop.

WebSocket serving uses `ws` with the existing `/ws?public-key=...` challenge and event payloads.

## Explore

The room, chat, input and draggable windows share one 64-column canvas. The top 18 rows display the upper left of the saved 96×22 banner. Rendering and drawing use the same coordinates. Older 16-row rooms show blank cells below their stored rows until a player draws there. No database conversion is needed.

Type or tap the chat area to enter text. Use Enter to send, and scroll with a wheel, touch or Page Up and Page Down. Use `/help` for commands and `/brush X` to set a drawing character. The server stores one Unicode code point per art cell. Chat wraps by grapheme.

`/makeitem` opens a window in the grid. Drag the border to move it, enter an item name and press Enter to submit, or use X or Escape to dismiss it. `WINDOW` events open the same window and `NPC_UPDATE` supplies portraits.

The renderer caches DOS glyphs, redraws changed cells on demand and uses one animation clock for window transitions. It honors reduced motion and keeps up to 500 wrapped log rows. Home uses the PixiJS ASCII renderer.
