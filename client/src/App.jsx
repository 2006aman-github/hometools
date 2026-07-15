import ClipboardInput from "./components/ClipboardInput";
import ClipboardList from "./components/ClipboardList";
import { useSocket } from "./hooks/useSocket";

/**
 * App
 * ---
 * Top-level layout: title bar, composer, and the live clipboard feed.
 * All real-time state lives in `useSocket` - this component just wires
 * it to the UI.
 */
export default function App() {
  const { items, connected, addItem, deleteItem } = useSocket();

  return (
    <div className="app">
      <header className="app__header">
        <div className="app__brand">
          <span className="app__logo" aria-hidden="true" />
          <h1 className="app__title">Drop</h1>
        </div>
        <span className={`status ${connected ? "status--online" : "status--offline"}`}>
          <span className="status__dot" />
          {connected ? "Live" : "Reconnecting…"}
        </span>
      </header>

      <main className="app__main">
        <ClipboardInput onAdd={addItem} />
        <ClipboardList items={items} onDelete={deleteItem} />
      </main>

      <footer className="app__footer">
        <p>Shared with every device on this network · nothing is saved after the server restarts</p>
      </footer>
    </div>
  );
}
