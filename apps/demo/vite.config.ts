import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { fileURLToPath } from "url";
import https from "https";
import http from "http";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: "configure-server",
      configureServer(server) {
        server.middlewares.use("/proxy", (req, res, next) => {
          const url = new URL(req.url!, `http://${req.headers.host}`);
          const target = url.searchParams.get("url");
          if (!target) {
            next();
            return;
          }

          const targetUrl = new URL(target);
          const proxyReq = (
            targetUrl.protocol === "https:" ? https : http
          ).request(
            target,
            {
              method: req.method,
              headers: {
                ...req.headers,
                host: targetUrl.host,
                origin: targetUrl.origin,
                referer: targetUrl.origin,
              },
              rejectUnauthorized: false,
            },
            (proxyRes) => {
              res.writeHead(proxyRes.statusCode || 200, proxyRes.headers);
              proxyRes.pipe(res);
            },
          );

          proxyReq.on("error", (err) => {
            console.error("Proxy error:", err);
            res.writeHead(500);
            res.end("Proxy error: " + err.message);
          });

          req.pipe(proxyReq);
        });
      },
    },
  ],
  resolve: {
    alias: {
      "@react-iframe/core": path.resolve(
        __dirname,
        "../../packages/react-iframe/src",
      ),
      "@react-iframe/dom": path.resolve(__dirname, "../../packages/dom/src"),
      "@react-iframe/devices": path.resolve(
        __dirname,
        "../../packages/devices/src",
      ),
    },
  },
});
