import "server-only";

import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";

export const ADMIN_SESSION_COOKIE = "virtual-lab-admin-session";
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 8;

function getSessionSecret(secret = process.env.ADMIN_SESSION_SECRET) {
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error("ADMIN_SESSION_SECRET must contain at least 32 bytes.");
  }
  return secret;
}

export function verifyAdminPassword(password: string, encodedHash = process.env.ADMIN_PASSWORD_HASH) {
  if (!encodedHash) throw new Error("ADMIN_PASSWORD_HASH is not configured.");
  const match = /^scrypt\$([a-f0-9]{32})\$([a-f0-9]{128})$/i.exec(encodedHash);
  if (!match) throw new Error("ADMIN_PASSWORD_HASH has an invalid format.");

  const salt = Buffer.from(match[1], "hex");
  const expected = Buffer.from(match[2], "hex");
  const actual = scryptSync(password, salt, expected.length);
  return timingSafeEqual(actual, expected);
}

export function createAdminSessionToken(now = Date.now(), secret?: string) {
  const signingSecret = getSessionSecret(secret);
  const expiresAt = Math.floor(now / 1000) + ADMIN_SESSION_MAX_AGE;
  const payload = `v1.${expiresAt}`;
  const signature = createHmac("sha256", signingSecret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyAdminSessionToken(token: string | undefined, now = Date.now(), secret?: string) {
  if (!token) return false;
  let signingSecret: string;
  try {
    signingSecret = getSessionSecret(secret);
  } catch {
    return false;
  }

  const [version, expiryValue, signature, ...rest] = token.split(".");
  if (version !== "v1" || !expiryValue || !signature || rest.length > 0) return false;

  const expiresAt = Number(expiryValue);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= Math.floor(now / 1000)) return false;

  const payload = `${version}.${expiryValue}`;
  const expected = createHmac("sha256", signingSecret).update(payload).digest();
  let actual: Buffer;
  try {
    actual = Buffer.from(signature, "base64url");
  } catch {
    return false;
  }
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
