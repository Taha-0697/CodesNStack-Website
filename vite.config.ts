import "dotenv/config";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const MAX_BODY_BYTES = 8 * 1024 * 1024;

function readJsonBody(req: any): Promise<any> {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer | string) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.length;
      if (total > MAX_BODY_BYTES) {
        req.destroy();
        reject(new Error("Payload too large (max 8 MB)."));
        return;
      }
      chunks.push(buf);
    });
    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf8");
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
    req.on("error", reject);
  });
}

function devApiPlugin(): Plugin {
  return {
    name: "codesnstack-dev-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const rawUrl = req.url || "";
        if (!rawUrl.startsWith("/api/")) return next();

        const [pathname, search = ""] = rawUrl.split("?");
        const parts = pathname.replace(/^\/api\//, "").split("/").filter(Boolean);
        const root = parts[0] || "";
        const rest = parts.slice(1);

        let handlerFile = "";
        let pathSegments = rest;

        if (root === "health" && rest.length === 0) {
          handlerFile = "/api/health.ts";
        } else if (root === "chat") {
          handlerFile = "/api/chat.ts";
        } else if (root === "auth") {
          handlerFile = "/api/auth.ts";
        } else if (root === "projects") {
          handlerFile = "/api/projects.ts";
        } else if (root === "reviews") {
          handlerFile = "/api/reviews.ts";
        } else if (root === "b2b") {
          handlerFile = "/api/b2b.ts";
        } else if (root === "marketing") {
          handlerFile = "/api/marketing.ts";
        } else if (root === "admin") {
          handlerFile = "/api/admin.ts";
        } else if (["users", "team", "inquiries", "upload"].includes(root)) {
          handlerFile = "/api/admin.ts";
          pathSegments = [root, ...rest];
        } else {
          res.statusCode = 404;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: `API route not found: ${pathname}` }));
          return;
        }

        try {
          const query: Record<string, string | string[]> = {};
          for (const [k, v] of new URLSearchParams(search)) {
            query[k] = v;
          }
          if (pathSegments.length > 0) {
            query.path = pathSegments;
          }

          const body =
            req.method && !["GET", "HEAD", "OPTIONS"].includes(req.method)
              ? await readJsonBody(req)
              : undefined;

          const vercelReq = Object.assign(req, { query, body });
          const vercelRes = Object.assign(res, {
            status(code: number) {
              res.statusCode = code;
              return vercelRes;
            },
            json(data: any) {
              if (!res.headersSent) {
                res.setHeader("Content-Type", "application/json");
              }
              res.end(JSON.stringify(data));
              return vercelRes;
            },
          });

          const mod = await server.ssrLoadModule(handlerFile);
          await mod.default(vercelReq, vercelRes);
        } catch (err: any) {
          console.error(`[dev-api] ${pathname} error:`, err);
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ error: err?.message || "Internal dev API error" }));
          }
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === "development" ? [devApiPlugin()] : [])],
  build: {
    target: "es2022",
    minify: "esbuild",
    cssMinify: "esbuild",
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes("node_modules/react-dom")) return "vendor-react";
          if (id.includes("node_modules/react/")) return "vendor-react";
          if (id.includes("node_modules/lucide-react")) return "vendor-icons";
        },
      },
    },
    chunkSizeWarningLimit: 500,
    sourcemap: mode === "development",
  },
}));
