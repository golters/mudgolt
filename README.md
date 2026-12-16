# mudgolt

## Prerequities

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
- `test:server` - Test SQLite compatibility and WebSocket authentication in temporary directories
- `test:client` - Test connection races, event logging, and notification sounds with Node (no browser installation)

The server runs TypeScript directly with Node; development uses `node --watch`.
The existing `./db/store.db` is opened in place with `node:sqlite`, with no data conversion. Run server commands from the repository root. The adapter preserves the async service API, but database operations execute synchronously and can block the event loop.

WebSocket serving still uses `ws`, preserving the `/ws?public-key=...` authentication flow and event payloads.

Tests initialize a fresh temporary database and, when a local `db/store.db` exists, back it up into another temporary directory for authentication testing. They do not write to the original database.


## Incoming glyph/window feature port

The October ZIP's features are adapted to the existing rendering implementation; no Three.js dependency is needed.

- `/makeitem` with no name opens a draggable, nonmodal item window. Enter a single item name and submit to use the existing command and server validation. Multiple windows, close/Escape, focus, NPC portraits, and short opening/closing transitions are supported. Motion follows the reduced-motion preference.
- `WINDOW` notifications open the same window. `NPC_UPDATE` supplies its optional portrait.
- `Glyph` and `stringToGlyphs` support grapheme clusters (including emoji sequences and combining marks). Terminal logs accept styled glyphs alongside existing Markdown and React messages. Glyph image entries accept HTTP(S) URLs; existing chat links, dropdown actions and embeds remain available.
- Input retains native paste and IME support. Terminal history is bounded to 500 entries, and mounted event listeners are removed on cleanup.
- Window transitions use brief CSS/Web Animations instead of per-cell timers or continuous render passes. The ZIP's placeholder input is completed using the existing item command.
- The existing banner renderer and PixiJS home renderer remain unchanged. The archive's 64×18 storage change is intentionally not applied: rooms and draw coordinates retain 96×22 compatibility. The full-screen Three.js terminal/shader replacement is not imported; the existing terminal and CRT styling provide the presentation.

Validation: `npm run check`, `npx tsc --noEmit -p client/tsconfig.json`, `node --test tests/glyphs.test.ts`, and `npm run build:client`. Window interactions were also checked in the existing Chrome browser without installing a browser or adding test dependencies. This is functional validation, not a new runtime performance benchmark.
