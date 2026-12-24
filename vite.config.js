import process from "node:process";
import borgonoveUi from "@borgonove/ui/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), borgonoveUi()],
  server: {
    proxy: { "/api": { target: process.env.API_PROXY_TARGET || "http://127.0.0.1:3000", changeOrigin: false } },
  },
});
