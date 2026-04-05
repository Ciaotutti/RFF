import express, { type Express } from "express";
import fs from "fs";
import fsPromises from "fs/promises";
import path from "path";

export function serveStatic(app: Express) {
  const distPath = path.resolve(__dirname, "public");
  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`,
    );
  }

  app.get('/sw.js', (_req, res) => {
    res.set({
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0',
    });
    res.sendFile(path.resolve(distPath, 'sw.js'));
  });

  app.use(express.static(distPath));

  app.use("*", async (_req, res, next) => {
    try {
      const indexPath = path.resolve(distPath, "index.html");
      let html = await fsPromises.readFile(indexPath, "utf-8");

      const nonce = res.locals.cspNonce;
      if (nonce) {
        html = html.replace(/<script /g, `<script nonce="${nonce}" `);
      }

      res.status(200).set({ "Content-Type": "text/html" }).end(html);
    } catch (err) {
      next(err);
    }
  });
}
