import { type Express } from "express";
import { createServer as createViteServer, createLogger } from "vite";
import { type Server } from "http";
import http from "http";
import viteConfig from "../vite.config";
import fs from "fs";
import path from "path";
import { nanoid } from "nanoid";
import { spawn, type ChildProcess } from "child_process";

const viteLogger = createLogger();

const MOCKUP_PORT = 24601;
let mockupProcess: ChildProcess | null = null;

function startMockupServer(): Promise<void> {
  return new Promise((resolve, reject) => {
    const mockupDir = path.resolve(import.meta.dirname, "..", "artifacts", "mockup-sandbox");
    if (!fs.existsSync(path.join(mockupDir, "package.json"))) {
      resolve();
      return;
    }

    if (mockupProcess) {
      try { mockupProcess.kill(); } catch {}
      mockupProcess = null;
    }

    mockupProcess = spawn("npx", ["vite", "--config", "vite.config.ts", "--host", "0.0.0.0"], {
      cwd: mockupDir,
      env: { ...process.env, PORT: String(MOCKUP_PORT), BASE_PATH: "/__mockup/" },
      stdio: "ignore",
      detached: false,
    });

    mockupProcess.on("error", (err) => {
      console.error(`[mockup-sandbox] Failed to start:`, err);
      mockupProcess = null;
      reject(err);
    });

    mockupProcess.on("exit", (code) => {
      console.log(`[mockup-sandbox] Process exited with code ${code}`);
      mockupProcess = null;
    });

    console.log(`[mockup-sandbox] Started on port ${MOCKUP_PORT}`);
    resolve();
  });
}

export async function setupVite(server: Server, app: Express) {
  try {
    await startMockupServer();
  } catch (err) {
    console.error("[mockup-sandbox] Failed to start mockup server:", err);
  }

  app.use("/__mockup", (req, res) => {
    const proxyReq = http.request(
      {
        hostname: "127.0.0.1",
        port: MOCKUP_PORT,
        path: "/__mockup" + req.url,
        method: req.method,
        headers: { ...req.headers, host: "127.0.0.1:" + MOCKUP_PORT },
      },
      (proxyRes) => {
        res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
        proxyRes.pipe(res, { end: true });
      }
    );
    proxyReq.on("error", () => {
      res.status(502).send("Mockup sandbox not available");
    });
    req.pipe(proxyReq, { end: true });
  });

  const serverOptions = {
    middlewareMode: true,
    hmr: { server, path: "/vite-hmr" },
    allowedHosts: true as const,
  };

  const vite = await createViteServer({
    ...viteConfig,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        process.exit(1);
      },
    },
    server: serverOptions,
    appType: "custom",
  });

  app.use(vite.middlewares);

  app.use("*", async (req, res, next) => {
    const url = req.originalUrl;

    if (url === '/sw.js') {
      return res.status(404).end();
    }

    try {
      const clientTemplate = path.resolve(
        import.meta.dirname,
        "..",
        "client",
        "index.html",
      );

      // always reload the index.html file from disk incase it changes
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`,
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });
}
