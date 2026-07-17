import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const draggableDebugDefine = {
  "process.env.DRAGGABLE_DEBUG": "undefined",
};

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // react-draggable 4.6+ reads process.env.DRAGGABLE_DEBUG on mousedown.
  // Without this, Vite leaves `process` undefined and drag/resize silently fail
  // (grab cursor shows, but text selection wins). See RGL issue #2268.
  define: draggableDebugDefine,
  optimizeDeps: {
    esbuildOptions: {
      define: draggableDebugDefine,
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:3001",
        changeOrigin: true,
      },
    },
  },
});
