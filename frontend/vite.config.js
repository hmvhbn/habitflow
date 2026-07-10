import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Dev server proxies /api -> FastAPI on :8200, so the browser sees same-origin.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.js",
  },
  server: {
    port: 5200,
    open: true,
    proxy: {
      "/api": { target: "http://localhost:8200", changeOrigin: true },
    },
  },
});
