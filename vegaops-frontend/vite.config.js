import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import basicSsl from "@vitejs/plugin-basic-ssl";

const GATEWAY_URL = process.env.VITE_GATEWAY_URL || 'http://localhost:8080';

export default defineConfig({
  plugins: [react(), basicSsl()],
  resolve: {
    alias: [{ find: "@", replacement: "/src" }],
  },
  server: {
    host: "0.0.0.0",
    port: 3000,
    allowedHosts: ["localhost", "127.0.0.1"],
    proxy: (function () {
      const GATEWAY = GATEWAY_URL;
      // If the browser is doing a page navigation (Accept: text/html), serve the
      // SPA index.html instead of proxying to the backend.  This prevents proxy
      // rules from swallowing React Router paths like /auth/sign-in or /dashboard/*.
      const bypass = (req) => {
        if (req.headers.accept?.includes('text/html')) return '/index.html';
      };
      // Suppress noisy proxy errors when the backend is down or drops connections
      const configure = (proxy) => {
        proxy.on('error', (err, _req, res) => {
          if (res && !res.headersSent && typeof res.writeHead === 'function') {
            res.writeHead(502, { 'Content-Type': 'text/plain' });
            res.end('Backend unavailable');
          }
        });
      };
      return {
        '/auth':          { target: GATEWAY, changeOrigin: true, bypass, configure },
        '/users':         { target: GATEWAY, changeOrigin: true, bypass, configure },
        '/mfa':           { target: GATEWAY, changeOrigin: true, bypass, configure },
        '/uploads':       { target: GATEWAY, changeOrigin: true, bypass, configure },
        '/dashboard':     { target: GATEWAY, changeOrigin: true, bypass, configure },
        '/identity':      { target: GATEWAY, changeOrigin: true, bypass, configure },
        '/tickets':       { target: GATEWAY, changeOrigin: true, bypass, configure },
        '/superops':      { target: GATEWAY, changeOrigin: true, bypass, configure },
        '/audit':         { target: GATEWAY, changeOrigin: true, bypass, configure },
        '/assets':        { target: GATEWAY, changeOrigin: true, bypass, configure },
        '/bitlocker':     { target: GATEWAY, changeOrigin: true, bypass, configure },
        '/notifications': { target: GATEWAY, changeOrigin: true, bypass, configure },
        '/ai':            { target: GATEWAY, changeOrigin: true, ws: true, bypass, configure },
        '/ws':            { target: GATEWAY, changeOrigin: true, ws: true, bypass, configure },
      };
    })(),
  },
  build: {
    target: "esnext",
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ["react", "react-dom", "react-router-dom"],
          charts: ["recharts", "apexcharts", "react-apexcharts"],
          ui: ["@material-tailwind/react", "@heroicons/react", "framer-motion"],
          auth: ["@azure/msal-browser", "@azure/msal-react", "@react-oauth/google"],
          pdf: ["jspdf", "jspdf-autotable", "html2canvas"],
        },
      },
    },
  },
});
