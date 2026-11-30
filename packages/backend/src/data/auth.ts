import * as argon2 from "argon2";
import { randomBytes } from "crypto";
import jwt from "jsonwebtoken";
import { database } from "./database.ts";
import { doesUserExistWithId } from "./user.ts";

import createMagicLinkQuery from "./queries/createMagicLink.sql";
import createPublicKeyForUserQuery from "./queries/createPublicKeyForUser.sql";
import createRefreshTokenQuery from "./queries/createRefreshToken.sql";
import createWebauthnChallengeQuery from "./queries/createWebauthnChallenge.sql";
import deleteExpiredMagicLinksQuery from "./queries/deleteExpiredMagicLinks.sql";
import deleteExpiredTokensQuery from "./queries/deleteExpiredTokens.sql";
import deleteExpiredWebauthnChallengesQuery from "./queries/deleteExpiredWebauthnChallenges.sql";
import deleteMagicLinkByIdQuery from "./queries/deleteMagicLinkById.sql";
import deleteRefreshTokenByIdQuery from "./queries/deleteRefreshTokenById.sql";
import deleteWebAuthnChallengeByIdQuery from "./queries/deleteWebAuthnChallengeById.sql";
import getMagicLinkByIdQuery from "./queries/getMagicLinkById.sql";
import getPublicKeyByExternalIdQuery from "./queries/getPublicKeyByExternalId.sql";
import getRefreshTokenByIdQuery from "./queries/getRefreshTokenById.sql";
import getValidatedMagicLinkByIdQuery from "./queries/getValidatedMagicLinkById.sql";
import getWebAuthnChallengeQuery from "./queries/getWebAuthnChallengeById.sql";
import setMagicLinkValidatedQuery from "./queries/setMagicLinkValidated.sql";
import updatePublicKeyCounterQuery from "./queries/updatePublicKeyCounter.sql";

const minute = 60 * 1000;
const hour = 60 * minute;
const day = 24 * hour;

const magicLinkExpiry = 15 * minute;
export const refreshTokenExpiry = 30 * day;
const webAuthnChallengeExpiry = 5 * minute;

const signingSecret = process.env.SIGNING_SECRET;
if (!signingSecret) {
  throw "Missing SIGNING_SECRET env variable";
}

// a real database would have a regular task that does this or something like that
// but we'll just run this whenever we create or query magic links
export function deleteExpiredMagicLinks() {
  return deleteExpiredMagicLinksQuery.runSync(database(), {
    expiration: Date.now() - magicLinkExpiry,
  });
}

export function deleteExpiredTokens() {
  deleteExpiredTokensQuery.runSync(database(), {
    expiration: Date.now() - refreshTokenExpiry,
  });
}

function deleteExpiredWebauthnChallenges() {
  deleteExpiredWebauthnChallengesQuery.runSync(database(), {
    expiration: Date.now() - webAuthnChallengeExpiry,
  });
}

export async function createMagicLink(email: string, session_ip: string, session_ua: string) {
  deleteExpiredMagicLinks();
  const id = randomBytes(32).toString("base64url");
  const secret = randomBytes(32).toString("base64url");
  const session_secret = randomBytes(32).toString("base64url");
  const [secret_hash, session_secret_hash] = await Promise.all([
    argon2.hash(secret),
    argon2.hash(session_secret),
  ]);

  createMagicLinkQuery.runSync(database(), {
    id,
    email,
    secret_hash,
    session_secret_hash,
    session_ip,
    session_ua,
    timestamp: Date.now(),
  });
  return { link: `/api/link/${id}/${secret}`, session_secret, id };
}

export async function validateMagicLink(id: string, secret: string) {
  deleteExpiredMagicLinks();

  const record = getMagicLinkByIdQuery.runSync(database(), { id });
  if (!record) {
    return false;
  }
  if (await argon2.verify(record.secret_hash, secret)) {
    setMagicLinkValidatedQuery.runSync(database(), { id, timestamp: Date.now(), validated: 1 });
    return true;
  }
  return false;
}

export async function consumeMagicLink(id: string, session_secret: string) {
  deleteExpiredMagicLinks();
  const record = getValidatedMagicLinkByIdQuery.runSync(database(), { id });
  if (!record) {
    return false;
  }
  if (await argon2.verify(record.session_secret_hash, session_secret)) {
    deleteMagicLinkByIdQuery.runSync(database(), { id });
    return record.email;
  }
  return false;
}

export async function consumeRefreshToken(
  refresh_token: string,
  session_ip: string,
  session_ua: string,
) {
  deleteExpiredTokens();

  const [refresh_token_id, refresh_token_secret] = refresh_token.split(".");

  if (!refresh_token_id || !refresh_token_secret) {
    return false;
  }

  const record = getRefreshTokenByIdQuery.runSync(database(), { id: refresh_token_id });
  if (!record) {
    return false;
  }
  if (!(await argon2.verify(record.refresh_token_secret_hash, refresh_token_secret))) {
    return false;
  }
  deleteRefreshTokenByIdQuery.runSync(database(), { id: refresh_token_id });
  return createTokensForUser(record.user_id, session_ip, session_ua);
}

export async function createTokensForUser(id: number, session_ip: string, session_ua: string) {
  deleteExpiredTokens();

  if (!doesUserExistWithId(id)) {
    throw new Error("Trying to create token for id that doesn't exist");
  }

  const access_token = await new Promise((resolve, reject) => {
    jwt.sign({ sub: id }, signingSecret!, { expiresIn: "30m" }, (err, encoded) => {
      if (err || !encoded) {
        return reject(err);
      }
      return resolve(encoded);
    });
  });

  const refresh_token_id = randomBytes(32).toString("base64url");
  const refresh_token_secret = randomBytes(32).toString("base64url");
  const refresh_token_secret_hash = await argon2.hash(refresh_token_secret);

  createRefreshTokenQuery.runSync(database(), {
    user_id: id,
    refresh_token_id,
    refresh_token_secret_hash,
    session_ip,
    session_ua,
    timestamp: Date.now(),
  });

  return {
    access_token,
    refresh_token: `${refresh_token_id}.${refresh_token_secret}`,
  };
}

export async function validateAccessToken(access_token: string) {
  try {
    const claims = await new Promise<jwt.JwtPayload>((resolve, reject) => {
      jwt.verify(access_token, signingSecret!, (err, claims) => {
        if (err || !claims) {
          return reject(err);
        }
        resolve(claims as jwt.JwtPayload);
      });
    });
    return claims;
  } catch (e) {
    return false;
  }
}

export async function saveWebauthnChallenge(challenge_id: string, challenge: string) {
  deleteExpiredWebauthnChallenges();
  createWebauthnChallengeQuery.runSync(database(), {
    challenge_id,
    challenge,
    timestamp: Date.now(),
  });
}

export async function consumeWebauthnChallenge(challenge_id: string): Promise<string | undefined> {
  deleteExpiredWebauthnChallenges();
  const registration = getWebAuthnChallengeQuery.runSync(database(), { id: challenge_id });
  if (registration?.challenge) {
    // consume the challenge
    deleteWebAuthnChallengeByIdQuery.runSync(database(), { id: challenge_id });
  }
  return registration?.challenge;
}
export async function associatePublicKeyWithUser(
  user_id: number,
  counter: number,
  public_key: string,
  external_id: string,
) {
  createPublicKeyForUserQuery.runSync(database(), { user_id, counter, public_key, external_id });
}

export async function getPublicKeyById(external_id: string) {
  return getPublicKeyByExternalIdQuery.runSync(database(), { external_id });
}

export async function updateCounter(external_id: string, counter: number) {
  updatePublicKeyCounterQuery.runSync(database(), { external_id, counter });
}
