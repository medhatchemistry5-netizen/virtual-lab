import { randomBytes, scryptSync } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  createAdminSessionToken,
  verifyAdminPassword,
  verifyAdminSessionToken,
} from "@/lib/auth/adminSession";

const sessionSecret = "a-session-secret-that-is-long-enough-for-tests";
const password = "test-password-only";
const salt = randomBytes(16);
const passwordHash = `scrypt$${salt.toString("hex")}$${scryptSync(password, salt, 64).toString("hex")}`;

describe("admin authentication helpers", () => {
  it("verifies the configured scrypt password hash", () => {
    expect(verifyAdminPassword(password, passwordHash)).toBe(true);
    expect(verifyAdminPassword("wrong-password", passwordHash)).toBe(false);
  });

  it("rejects malformed or expired session tokens", () => {
    const now = 1_800_000_000_000;
    const token = createAdminSessionToken(now, sessionSecret);

    expect(verifyAdminSessionToken(token, now + 1000, sessionSecret)).toBe(true);
    expect(verifyAdminSessionToken(token, now + 9 * 60 * 60 * 1000, sessionSecret)).toBe(false);
    expect(verifyAdminSessionToken(`${token}broken`, now, sessionSecret)).toBe(false);
  });
});
