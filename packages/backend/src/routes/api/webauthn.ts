import {
  associatePublicKeyWithUser,
  consumeWebauthnChallenge,
  createTokensForUser,
  getPublicKeyById,
  saveWebauthnChallenge,
  updateCounter,
} from "#data/auth.ts";
import { getUserById } from "#data/user.ts";
import { authenticationMiddleware } from "#middleware/authentication.ts";
import type { WebauthnLoginRequest } from "@kitchensync/common/loginmodel";
import Router from "@koa/router";
import { type AttestationResult, Fido2Lib } from "fido2-lib";
import bodyParser from "koa-bodyparser";
import { randomBytes } from "node:crypto";
import { refreshTokenCookieSettings } from "./auth.ts";

export const webAuthnRouter = new Router();

function getFidoForRp(rpId: string) {
  return new Fido2Lib({
    timeout: 42,
    rpId,
    rpName: "Kitchen Sync",
    rpIcon: "https://sync.kitchen/logo.png",
    challengeSize: 128,
    attestation: "none",
    cryptoParams: [-7, -257],
    authenticatorAttachment: "platform",
    authenticatorRequireResidentKey: true,
    authenticatorUserVerification: "preferred",
  });
}
// called by a signed in user to begin the process of associating with a passkey
webAuthnRouter.get("/register", authenticationMiddleware, async (ctx) => {
  const fido2 = getFidoForRp(ctx.request.hostname);

  const registrationOptions = await fido2.attestationOptions();

  const userInfo = await getUserById(ctx.claims.sub);

  if (!userInfo) {
    throw 400;
  }

  const user: Omit<PublicKeyCredentialCreationOptions["user"], "id"> & { id: string } = {
    ...registrationOptions.user,
    id: new Uint8Array(randomBytes(16)).toBase64(),
    name: userInfo.email,
    displayName: userInfo.email,
  };

  const challengeBase64 = new Uint8Array(registrationOptions.challenge).toBase64();
  const challengeId = new Uint8Array(randomBytes(32)).toBase64();
  await saveWebauthnChallenge(challengeId, challengeBase64);

  ctx.body = {
    ...registrationOptions,
    user,
    challenge: challengeBase64,
    challengeId,
  };
});

function isRegisterRequest(body: unknown): body is { challengeId: string } {
  return !!body && typeof body === "object" && "challengeId" in body;
}

webAuthnRouter.post("/register", authenticationMiddleware, bodyParser(), async (ctx) => {
  const clientAttestationResponse = ctx.request.body as AttestationResult;
  if (!isRegisterRequest(ctx.request.body)) {
    ctx.status = 400;
    ctx.body = {
      success: false,
      error: "Missing challengeId",
    };
    return;
  }
  const challenge = await consumeWebauthnChallenge(ctx.request.body.challengeId);
  if (!challenge) {
    ctx.status = 403;
    ctx.body = {
      success: false,
      error: "No stored challenge, did it time out?",
    };
    return;
  }
  const fido2 = getFidoForRp(ctx.request.hostname);
  // type is wrong because it's string encoded on the client
  const idBase64 = clientAttestationResponse.rawId as unknown as string;
  clientAttestationResponse.rawId = Uint8Array.fromBase64(idBase64).buffer;

  try {
    const result = await fido2.attestationResult(clientAttestationResponse, {
      challenge,
      origin: ctx.request.headers.origin!, // this should maybe be hardcoded per environment or something, or saved with the initial request
      factor: "either",
    });
    await associatePublicKeyWithUser(
      ctx.claims.sub,
      result.authnrData.get("counter"),
      result.authnrData.get("credentialPublicKeyPem"),
      idBase64,
    );
    ctx.body = {
      success: true,
    };
  } catch (e) {
    console.error(e);
    ctx.status = 403;
    ctx.body = {
      success: false,
      error: "Failed to validate attestation challenge",
    };
  }
});

webAuthnRouter.get("/login", async (ctx) => {
  const fido2 = getFidoForRp(ctx.request.hostname);
  const assertionOptions = await fido2.assertionOptions();

  const challengeBase64 = new Uint8Array(assertionOptions.challenge).toBase64();
  const challengeId = new Uint8Array(randomBytes(32)).toBase64();
  await saveWebauthnChallenge(challengeId, challengeBase64);

  ctx.body = { ...assertionOptions, challenge: challengeBase64, challengeId };
});

function isLoginRequest(body: unknown): body is { challengeId: string } {
  return !!body && typeof body === "object" && "challengeId" in body;
}

webAuthnRouter.post("/login", bodyParser(), async (ctx) => {
  const clientAssertionResponse = ctx.request.body as WebauthnLoginRequest;
  if (!isLoginRequest(ctx.request.body)) {
    ctx.status = 400;
    ctx.body = {
      success: false,
      error: "Missing challengeId",
    };
    return;
  }
  const challenge = await consumeWebauthnChallenge(ctx.request.body.challengeId);
  if (!challenge) {
    ctx.status = 403;
    ctx.body = {
      success: false,
      error: "No stored challenge, did it time out?",
    };
    return;
  }
  // TODO: we should probably also check if the user associated with the pubkey exists
  const publicKeyData = await getPublicKeyById(clientAssertionResponse.id);
  if (!publicKeyData) {
    ctx.status = 403;
    ctx.body = {
      success: false,
      error: "No user associated with that credential",
    };
    return;
  }
  const fido2 = getFidoForRp(ctx.request.hostname);
  const result = await fido2.assertionResult(
    {
      id: Uint8Array.fromBase64(clientAssertionResponse.id).buffer,
      response: {
        clientDataJSON: clientAssertionResponse.response.clientDataJSON,
        authenticatorData: Uint8Array.fromBase64(clientAssertionResponse.response.authenticatorData)
          .buffer,
        signature: clientAssertionResponse.response.signature,
        userHandle: clientAssertionResponse.response.userHandle,
      },
    },
    {
      challenge,
      origin: ctx.request.headers.origin!, // this should maybe be hardcoded per environment or something, or saved with the initial request
      factor: "either",
      prevCounter: publicKeyData.counter!,
      publicKey: publicKeyData.public_key!,
      userHandle: clientAssertionResponse.response.userHandle ?? null,
    },
  );
  if (result.audit.validExpectations && result.audit.validRequest) {
    await updateCounter(clientAssertionResponse.id, result.authnrData.get("counter"));
    const tokens = await createTokensForUser(
      publicKeyData.user_id!,
      ctx.request.ip,
      ctx.request.header["user-agent"] ?? "No UA",
    );
    ctx.cookies.set("refresh_token", tokens.refresh_token, refreshTokenCookieSettings);
    ctx.response.body = { success: true, access_token: tokens.access_token };
    return;
  }

  ctx.status = 403;
  ctx.body = {
    success: false,
    error: "Failed to validate login",
  };
});
