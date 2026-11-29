import type Koa from "koa";
import koaConnect from "koa-connect";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import * as vite from "vite";

export let devServerRequestHandler: Koa.Middleware | undefined = undefined;

export async function RegisterViteHandler(app: Koa) {
  const frontendDir = path.dirname(fileURLToPath(import.meta.resolve("@kitchensync/frontend")));
  const devServer = await vite.createServer({
    base: "/vite/",
    configFile: path.join(frontendDir, "vite.config.ts"),
    configLoader: "native",
    appType: "spa",
    server: {
      middlewareMode: true,
    },
  });

  devServerRequestHandler = koaConnect(devServer.middlewares);
  app.use(devServerRequestHandler);
}
