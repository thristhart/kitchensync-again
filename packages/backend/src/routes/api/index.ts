import Router from "@koa/router";
import { authRouter } from "./auth.ts";
import { linkRouter } from "./links.ts";
import { userRouter } from "./user.ts";
import { webAuthnRouter } from "./webauthn.ts";

export const apiRouter = new Router();
apiRouter.use("/webauthn", webAuthnRouter.routes(), webAuthnRouter.allowedMethods());

apiRouter.use("/auth", authRouter.routes(), authRouter.allowedMethods());
apiRouter.use("/link", linkRouter.routes(), linkRouter.allowedMethods());
apiRouter.use("/user", userRouter.routes(), userRouter.allowedMethods());
