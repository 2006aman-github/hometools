import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Bind to 0.0.0.0 so other devices on the LAN can open the dev server too.
    host: "0.0.0.0",
    port: 5173,
  },
});
