/**
 * Drop - Shared Clipboard Server
 * ------------------------------
 * An Express + Socket.IO server that keeps an in-memory "clipboard"
 * (an array of items) per network, and broadcasts changes to every
 * connected client on that same network in real time.
 *
 * ROOM MODEL
 * ----------
 * There's no login and no room codes to type. Instead, everyone behind
 * the same public IP address - i.e. everyone on the same home/office
 * WiFi, since that's what NAT does - is automatically grouped into one
 * private room. Someone on a different network gets a completely
 * separate, empty clipboard, with zero setup on either side.
 *
 * This is a heuristic, not cryptographic isolation:
 *   - Great fit for "everyone on my home WiFi" (the target use case).
 *   - Mobile data / some ISPs use CGNAT, where unrelated people can
 *     share one public IP and would incorrectly land in the same room.
 *   - VPN users get grouped by their VPN exit IP, not their real network.
 *
 * There is no database and no persistence by design - restarting the
 * server wipes every room's clipboard.
 */

const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");
const { randomUUID, createHash } = require("crypto");

const PORT = process.env.PORT || 4000;

// How long to keep a room's clipboard in memory after the last device on
// that network disconnects. Long enough to survive a brief network blip
// or someone closing/reopening the tab; short enough not to leak memory
// from every random visitor forever.
const ROOM_GRACE_PERIOD_MS = 10 * 60 * 1000; // 10 minutes

const app = express();

// Required when deployed behind a reverse proxy / load balancer (Render,
// Railway, Fly.io, Heroku, nginx, etc.) so that `req.ip` / X-Forwarded-For
// reflect the real visitor IP instead of the proxy's own address.
app.set("trust proxy", true);

app.use(cors());
app.use(express.json());

const server = http.createServer(app);

// Socket.IO server - CORS wide open since room isolation is handled by
// IP-based rooms below, not by origin restrictions.
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

/**
 * In-memory clipboard store, one array per room.
 * roomKey -> [{ id, text, createdAt }, ...]
 * This is intentionally the ONLY source of truth - no DB, no files.
 */
const roomClipboards = new Map();

/** Pending cleanup timers for rooms that have gone empty. roomKey -> Timeout */
const roomCleanupTimers = new Map();

/**
 * Resolves the "network identity" for a socket: the public IP it
 * connected from (honoring X-Forwarded-For behind a proxy), normalized
 * and hashed so raw IPs are never stored, logged, or sent to clients.
 */
function getRoomKey(socket) {
  const forwardedFor = socket.handshake.headers["x-forwarded-for"];
  let ip = forwardedFor ? forwardedFor.split(",")[0].trim() : socket.handshake.address;

  // Normalize IPv4-mapped IPv6 addresses like "::ffff:192.168.1.23".
  if (ip && ip.startsWith("::ffff:")) {
    ip = ip.slice("::ffff:".length);
  }

  // Hash rather than using the raw IP as the room key - it's still one
  // room per network, but nobody can read a real IP off the wire.
  const hash = createHash("sha256").update(ip || "unknown").digest("hex").slice(0, 16);
  return `net:${hash}`;
}

function getRoomItems(roomKey) {
  if (!roomClipboards.has(roomKey)) {
    roomClipboards.set(roomKey, []);
  }
  return roomClipboards.get(roomKey);
}

/** Cancels any scheduled cleanup for a room - called when a device (re)joins it. */
function cancelRoomCleanup(roomKey) {
  const timer = roomCleanupTimers.get(roomKey);
  if (timer) {
    clearTimeout(timer);
    roomCleanupTimers.delete(roomKey);
  }
}

/** Schedules a room's clipboard to be freed once nobody on that network is connected. */
function scheduleRoomCleanup(roomKey) {
  cancelRoomCleanup(roomKey);
  const timer = setTimeout(() => {
    const stillOccupied = io.sockets.adapter.rooms.get(roomKey)?.size > 0;
    if (!stillOccupied) {
      roomClipboards.delete(roomKey);
    }
    roomCleanupTimers.delete(roomKey);
  }, ROOM_GRACE_PERIOD_MS);
  roomCleanupTimers.set(roomKey, timer);
}

/** Simple health check route, handy for debugging. */
app.get("/health", (req, res) => {
  res.json({ status: "ok", activeRooms: roomClipboards.size, online: io.engine.clientsCount });
});

io.on("connection", (socket) => {
  const roomKey = getRoomKey(socket);
  socket.join(roomKey);
  socket.data.roomKey = roomKey;
  cancelRoomCleanup(roomKey);

  const roomSize = io.sockets.adapter.rooms.get(roomKey)?.size || 1;
  console.log(`[drop] client connected → room ${roomKey} (${roomSize} on this network)`);

  // 1. Send the newly connected client the current state for *its room
  //    only*. This is how devices on the same WiFi see one shared
  //    clipboard while every other network sees something completely
  //    separate.
  socket.emit("clipboard:init", getRoomItems(roomKey));

  // 2. A client wants to add a new clipboard item.
  socket.on("clipboard:add", (payload) => {
    const text = typeof payload === "string" ? payload : payload?.text;
    if (!text || !text.trim()) return; // ignore empty/whitespace-only submissions

    const newItem = {
      id: randomUUID(),
      text: text.trim(),
      createdAt: Date.now(),
    };

    const items = getRoomItems(roomKey);
    roomClipboards.set(roomKey, [newItem, ...items]);

    // Broadcast only to sockets in this room (i.e. this network), not
    // every connected client globally.
    io.to(roomKey).emit("clipboard:added", newItem);
  });

  // 3. A client wants to delete an item - scoped to its own room.
  socket.on("clipboard:delete", (id) => {
    const items = getRoomItems(roomKey);
    const existed = items.some((item) => item.id === id);
    if (!existed) return;

    roomClipboards.set(roomKey, items.filter((item) => item.id !== id));
    io.to(roomKey).emit("clipboard:deleted", id);
  });

  socket.on("disconnect", () => {
    const remaining = io.sockets.adapter.rooms.get(roomKey)?.size || 0;
    console.log(`[drop] client disconnected from room ${roomKey} (${remaining} left on this network)`);

    // Nobody left on this network right now - start the grace period
    // before freeing its clipboard from memory.
    if (remaining === 0) {
      scheduleRoomCleanup(roomKey);
    }
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`\n  Drop server running`);
  console.log(`  Local:   http://localhost:${PORT}`);
  console.log(`  Network: http://<your-lan-ip>:${PORT}\n`);
});
