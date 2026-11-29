import { devServerRequestHandler } from "#vite.ts";
import type Application from "koa";
import type { ParameterizedContext } from "koa";
import send from "koa-send";
import path from "path";
import { fileURLToPath } from "url";

export async function sendPackageFile(
  ctx: ParameterizedContext,
  packagePath: string,
  next: Application.Next,
) {
  // this always handles the request as index.html essentially. will need to fix if we're doing anything more complex
  if (devServerRequestHandler) {
    return devServerRequestHandler(ctx, next);
  }
  const resolvedPath = fileURLToPath(import.meta.resolve(packagePath));
  return send(ctx, path.basename(resolvedPath), {
    root: path.dirname(resolvedPath),
  });
}
