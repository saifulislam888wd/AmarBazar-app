import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { fileURLToPath } from "node:url";

const currentDir = path.dirname(fileURLToPath(import.meta.url));

const transformJsxInJs = () => ({
  name: "transform-jsx-in-js",
  enforce: "pre",
  async transform(code, id) {
    const sourceId = id.split("?", 1)[0];
    if (!sourceId.endsWith(".js") || sourceId.includes("/node_modules/")) return null;

    const viteTransformers = await import("vite");
    if (viteTransformers.transformWithOxc) {
      return viteTransformers.transformWithOxc(code, sourceId, { lang: "jsx" });
    }

    return viteTransformers.transformWithEsbuild(code, sourceId, { loader: "jsx", jsx: "automatic" });
  },
});

export default defineConfig({
  envPrefix: ["VITE_", "NEXT_PUBLIC_"],
  esbuild: {
    loader: "jsx",
    include: /\.[jt]sx?$/,
    exclude: [],
  },
  optimizeDeps: {
    esbuildOptions: {
      loader: { ".js": "jsx" },
    },
  },
  plugins: [
    react(),
    transformJsxInJs(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      "next/link": path.join(currentDir, "src/compat/NextLink.jsx"),
      "next/navigation": path.join(currentDir, "src/compat/NextNavigation.js"),
    },
  },
  server: {
    port: 5173,
    strictPort: true
  }
});
