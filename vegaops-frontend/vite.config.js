import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import basicSsl from "@vitejs/plugin-basic-ssl";

export default defineConfig({
  plugins: [react(), basicSsl()],
  resolve: {
    alias: [{ find: "@", replacement: "/src" }],
  },
  server: {
    host: "0.0.0.0",
    port: 3000,
    allowedHosts: true,
    proxy: (function () {
      const GATEWAY = 'http://localhost:8080';
      // If the browser is doing a page navigation (Accept: text/html), serve the
      // SPA index.html instead of proxying to the backend.  This prevents proxy
      // rules from swallowing React Router paths like /auth/sign-in or /dashboard/*.
      const bypass = (req) => {
        if (req.headers.accept?.includes('text/html')) return '/index.html';
      };
      return {
        '/auth':          { target: GATEWAY, changeOrigin: true, bypass },
        '/users':         { target: GATEWAY, changeOrigin: true, bypass },
        '/mfa':           { target: GATEWAY, changeOrigin: true, bypass },
        '/uploads':       { target: GATEWAY, changeOrigin: true, bypass },
        '/dashboard':     { target: GATEWAY, changeOrigin: true, bypass },
        '/identity':      { target: GATEWAY, changeOrigin: true, bypass },
        '/tickets':       { target: GATEWAY, changeOrigin: true, bypass },
        '/superops':      { target: GATEWAY, changeOrigin: true, bypass },
        '/audit':         { target: GATEWAY, changeOrigin: true, bypass },
        '/assets':        { target: GATEWAY, changeOrigin: true, bypass },
        '/bitlocker':     { target: GATEWAY, changeOrigin: true, bypass },
        '/notifications': { target: GATEWAY, changeOrigin: true, bypass },
        '/ai':            { target: GATEWAY, changeOrigin: true, ws: true, bypass },
        '/ws':            { target: GATEWAY, changeOrigin: true, ws: true, bypass },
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
