import { createLobby, getLobbyFromDatabaseById } from "#data/lobby.ts";
import { sendPackageFile } from "#sendpackagefile.ts";
import Router from "@koa/router";
import { apiRouter } from "./api/index.ts";

export const rootRouter = new Router();

rootRouter.use("/api", apiRouter.routes(), apiRouter.allowedMethods());

rootRouter.get(["/create", "/"], async (ctx) => {
  const id = createLobby();
  ctx.redirect(id);
});

rootRouter.get("/:id", async (ctx, next) => {
  if (!ctx.params.id) {
    ctx.status = 400;
    return;
  }
  const lobby = getLobbyFromDatabaseById(ctx.params.id);
  if (!lobby) {
    ctx.status = 404;
    return;
  }

  return sendPackageFile(ctx, "@kitchensync/frontend/index.html", next);
});

rootRouter.get("/:id/data", async (ctx, next) => {});
