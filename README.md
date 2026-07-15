# Drop 💧

A dead-simple shared clipboard for a WiFi network. Everyone on the same
network sees the exact same floating clipboard — add text and it instantly
appears on every connected device; delete it and it disappears everywhere.
No accounts, no database, no room codes to share, no setup beyond
`npm install`.

## How "same network" is detected

Drop can run as one central server used by many different households/offices
at once, while still keeping each network's clipboard private. It does this
by automatically grouping connections by **public IP address**: everyone
behind the same home/office router shares one public IP (that's what NAT
does), so devices on the same WiFi land in the same room with zero setup,
while a different network gets a completely separate, empty clipboard.

This is a heuristic, not cryptographic isolation — worth knowing before
relying on it:
- ✅ Great fit for "everyone on my home/office WiFi."
- ⚠️ Mobile data and some ISPs use CGNAT, where unrelated people can share
  one public IP and would incorrectly land in the same room.
- ⚠️ VPN users get grouped by their VPN exit server's IP, not their real
  network.

Raw IPs are never stored or sent to clients — the server only keeps a
one-way hash of each IP as the room key (see `getRoomKey` in
`server/index.js`).

## Stack

- **Client:** React + Vite, Socket.IO client
- **Server:** Node.js + Express, Socket.IO
- **Storage:** in-memory only (an array on the server) — restarting the
  server clears the clipboard, by design

## Project structure

```
drop/
├── server/               # Express + Socket.IO backend
│   ├── index.js          # All server logic (single shared room, in-memory store)
│   └── package.json
└── client/                # React (Vite) frontend
    ├── src/
    │   ├── components/
    │   │   ├── ClipboardInput.jsx   # Composer: textarea + Add button
    │   │   ├── ClipboardCard.jsx    # One clipboard entry (copy/delete/link detection)
    │   │   ├── ClipboardList.jsx    # Renders the feed, orchestrates enter/exit animation
    │   │   └── EmptyState.jsx       # Empty clipboard illustration/copy
    │   ├── hooks/
    │   │   └── useSocket.js         # All Socket.IO connection + sync logic, isolated
    │   ├── utils/
    │   │   ├── timeAgo.js           # "2 min ago" style relative timestamps
    │   │   └── linkify.js           # Detects URLs for clickable links
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── index.css                # Design tokens, layout, animations, dark mode
    ├── public/                      # PWA manifest, icons, service worker
    └── vite.config.js
```

## Running it locally

You need two terminals — one for the server, one for the client.

```bash
# Terminal 1 — backend (default port 4000)
cd server
npm install
npm start

# Terminal 2 — frontend (default port 5173)
cd client
npm install
npm run dev
```

Open the URL Vite prints (e.g. `http://localhost:5173`).

## Using it across your LAN

1. Find your computer's LAN IP address (e.g. `192.168.1.23`).
   - macOS/Linux: `ifconfig | grep inet`
   - Windows: `ipconfig`
2. Start both server and client as above — they already bind to `0.0.0.0`
   so other devices can reach them.
3. On any other device connected to the **same Wi-Fi/network**, open:
   `http://<your-lan-ip>:5173`

The client automatically figures out the right server address from
whatever hostname you used to load the page, so `192.168.1.23:5173` will
correctly talk to `192.168.1.23:4000` — no configuration needed.

If you want to point the client at a different server explicitly (e.g. a
production deployment), set `VITE_SERVER_URL` in a `.env` file inside
`client/`:

```
VITE_SERVER_URL=http://192.168.1.23:4000
```

## Building for production

```bash
cd client
npm run build   # outputs static files to client/dist
```

Serve `client/dist` with any static file server (or have the Express
server serve it — see `server/index.js` for where to add
`express.static` if you want a single combined server).

## Design notes

- **Real-time sync model:** the server keeps one clipboard array per room
  (`roomClipboards: Map<roomKey, items[]>`), where `roomKey` is a hash of
  the connecting device's public IP. On connect, a client joins its room
  and receives that room's current state via `clipboard:init`. From then
  on, `clipboard:added` / `clipboard:deleted` events are broadcast only to
  that room — no polling, no refresh, and no crosstalk between networks.
- **No accounts, no manual rooms:** there's nothing to log into and no
  code to share — the network you're on *is* the room, detected
  automatically.
- **Memory cleanup:** a room's clipboard is kept for a 10-minute grace
  period after the last device on that network disconnects (in case of a
  brief WiFi drop or a closed tab), then freed — see
  `scheduleRoomCleanup` in `server/index.js`.
- **Animations:** new cards "ripple" in and deleted cards "dissolve" out,
  echoing the drop/water motif; exit animation is sequenced in
  `ClipboardList.jsx` so cards animate out before leaving the DOM.
- **PWA:** installable on Android/iOS via the manifest + a minimal service
  worker that only caches the static app shell — it never caches
  Socket.IO traffic, since the whole point is always-live data.
