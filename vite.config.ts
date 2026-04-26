import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";
import { metaImagesPlugin } from "./vite-plugin-meta-images";

export default defineConfig({
  plugins: [
    react(),
    runtimeErrorOverlay(),
    tailwindcss(),
    metaImagesPlugin(),
    ...(process.env.NODE_ENV !== "production" &&
    process.env.REPL_ID !== undefined
      ? [
          await import("@replit/vite-plugin-cartographer").then((m) =>
            m.cartographer(),
          ),
          await import("@replit/vite-plugin-dev-banner").then((m) =>
            m.devBanner(),
          ),
        ]
      : []),
  ],
  resolve: {
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime"],
    alias: {
      react: path.resolve(import.meta.dirname, "node_modules/react"),
      "react-dom": path.resolve(import.meta.dirname, "node_modules/react-dom"),
      "react/jsx-runtime": path.resolve(import.meta.dirname, "node_modules/react/jsx-runtime"),
      "react/jsx-dev-runtime": path.resolve(import.meta.dirname, "node_modules/react/jsx-dev-runtime"),
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets"),
    },
  },
  css: {
    postcss: {
      plugins: [],
    },
  },
  root: path.resolve(import.meta.dirname, "client"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
    rollupOptions: {
      output: {
        // Stable, predictable filenames per role bundle. Page grouping is
        // achieved structurally — each `bundles/<role>.ts` file statically
        // imports every page in that role, so Rollup naturally produces
        // one chunk per dynamic-imported bundle, containing the bundle
        // file plus all of its pages. Shared modules (UI primitives,
        // hooks, layouts, vendor code) used by the main entry are
        // hoisted by Rollup into the main entry chunk automatically, so
        // role chunks do not statically import each other.
        chunkFileNames(chunkInfo) {
          const facade = chunkInfo.facadeModuleId ?? "";
          if (facade.endsWith("/client/src/bundles/trader.ts")) {
            return "assets/trader-portal-[hash].js";
          }
          if (facade.endsWith("/client/src/bundles/market-manager.ts")) {
            return "assets/market-manager-portal-[hash].js";
          }
          if (facade.endsWith("/client/src/bundles/organiser.ts")) {
            return "assets/organiser-portal-[hash].js";
          }
          return "assets/[name]-[hash].js";
        },
      },
    },
  },
  server: {
    host: "0.0.0.0",
    allowedHosts: true,
    fs: {
      strict: true,
      deny: ["**/.*"],
    },
  },
});
