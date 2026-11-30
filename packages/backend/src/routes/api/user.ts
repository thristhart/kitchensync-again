import { getUserById } from "#data/user.ts";
import { authenticationMiddleware } from "#middleware/authentication.ts";
import Router from "@koa/router";

export const userRouter = new Router();

userRouter.use(authenticationMiddleware);

userRouter.get<{}, { claims: { sub: number } }>("/self", async (ctx) => {
  const user = await getUserById(ctx.claims.sub);
  ctx.body = user;
});
