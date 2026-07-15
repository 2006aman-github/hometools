import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

// The server URL is injected at build time via Vite env vars, falling back
// to "same host, port 4000" which works out of the box for LAN usage -
// e.g. a phone on the same Wi-Fi opens http://192.168.1.23:5173 and this
// resolves to http://192.168.1.23:4000 automatically.
const SERVER_URL =
  import.meta.env.VITE_SERVER_URL || `${window.location.protocol}//${window.location.hostname}:4000`;

/**
 * useSocket
 * ---------
 * Owns the Socket.IO connection and keeps a local `items` array in sync
 * with the single shared clipboard room on the server. This is the only
 * place in the app that talks to the network - components just call
 * `addItem` / `deleteItem` and read `items` / `connected`.
 */
export function useSocket() {
  const [items, setItems] = useState([]);
  const [connected, setConnected] = useState(false);
  const socketRef = useRef(null);

  useEffect(() => {
    const socket = io(SERVER_URL, {
      transports: ["websocket", "polling"],
    });
    socketRef.current = socket;

    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));

    // Full snapshot sent once, right after connecting.
    socket.on("clipboard:init", (initialItems) => {
      setItems(initialItems);
    });

    // A new item was added by *any* client (including possibly this one).
    socket.on("clipboard:added", (item) => {
      setItems((prev) => [item, ...prev]);
    });

    // An item was removed by *any* client.
    socket.on("clipboard:deleted", (id) => {
      setItems((prev) => prev.filter((item) => item.id !== id));
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const addItem = (text) => {
    socketRef.current?.emit("clipboard:add", { text });
  };

  const deleteItem = (id) => {
    socketRef.current?.emit("clipboard:delete", id);
  };

  return { items, connected, addItem, deleteItem };
}
