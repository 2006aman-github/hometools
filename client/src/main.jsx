import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Register the service worker for basic PWA support (installable /
// "Add to Home Screen"). This intentionally does NOT cache the socket
// connection or API calls - only the static app shell - since the whole
// point of Drop is always-fresh, real-time data.
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Non-fatal: the app still works perfectly as a regular web page.
    });
  });
}
