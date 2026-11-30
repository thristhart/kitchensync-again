import { consumeMagicLink, createTokensForUser, validateMagicLink } from "#data/auth.ts";
import { doesUserExistWithEmail, getUserByEmail, registerUser } from "#data/user.ts";
import Router from "@koa/router";
import { refreshTokenCookieSettings } from "./auth.ts";

export const linkRouter = new Router();

linkRouter.get("/:id/:token", async (ctx, next) => {
  if (!ctx.params.id || !ctx.params.token) {
    ctx.response.body = "Missing id or token";
    ctx.response.status = 401;
    return;
  }
  const email = await validateMagicLink(ctx.params.id, ctx.params.token);
  if (!email) {
    ctx.response.body = "Failed to validate login link. Did it expire?";
    ctx.response.status = 401;
    return;
  }
  ctx.response.body = "valid, yay. your email is " + email;
});

linkRouter.get("/consume/:id/:session_secret", async (ctx, next) => {
  if (!ctx.params.id || !ctx.params.session_secret) {
    ctx.response.body = "Missing id or session_secret";
    ctx.response.status = 401;
    return;
  }
  const email = await consumeMagicLink(ctx.params.id, ctx.params.session_secret);
  if (!email) {
    ctx.response.body = { success: false };
    ctx.response.status = 401;
    return;
  }
  // maybe there should be an explicit register flow instead of just creating on login attempt?
  // but for now, just make the user if they don't exist
  if (!doesUserExistWithEmail(email)) {
    await registerUser(email);
  }
  const user = await getUserByEmail(email);
  if (!user) {
    ctx.response.body = { success: false };
    ctx.response.status = 500;
    console.error("Somehow there wasn't a user when consuming magic link");
    return;
  }
  const tokens = await createTokensForUser(
    user.id,
    ctx.request.ip,
    ctx.request.header["user-agent"] ?? "No UA",
  );
  ctx.cookies.set("refresh_token", tokens.refresh_token, refreshTokenCookieSettings);
  ctx.response.body = { success: true, access_token: tokens.access_token };
});
