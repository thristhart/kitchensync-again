import { logMiddleware } from "#middleware/logging.ts";
import { RegisterViteHandler } from "#vite.ts";
import Koa from "koa";
import staticMiddleware from "koa-static";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { rootRouter } from "./routes/index.ts";

const app = new Koa();

app.proxy = true;
app.keys = ["kitchensync"];
if (process.env.KOA_KEY) {
  app.keys.push(process.env.KOA_KEY);
}

// tell koa that we're in a secure cookies context (behind an https proxy)
app.use(async (ctx, next) => {
  ctx.cookies.secure = true;
  await next();
});
app.use(logMiddleware);

app.use(rootRouter.routes());

if (process.argv.includes("--dev")) {
  await RegisterViteHandler(app);
} else {
  app.use(
    staticMiddleware(
      path.dirname(fileURLToPath(import.meta.resolve("@kitchensync/frontend/index.html"))),
    ),
  );
}

console.log("listening on", `http://localhost:3000`);

app.listen(3000);
