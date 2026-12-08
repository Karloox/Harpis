import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Proof that a browser came from the password-reset e-mail link. Signed with a server secret,
 * so holding a session is not enough to make one. Without RECOVERY_SECRET nothing verifies.
 */
const mac = (secret: string, userId: string, expires: number) =>
  createHmac("sha256", secret).update(`recovery.${userId}.${expires}`).digest("hex");

export const RECOVERY_SECONDS = 600;

export function signRecovery(userId: string, now = Date.now()) {
  const secret = process.env.RECOVERY_SECRET;
  if (!secret) return "";
  const expires = now + RECOVERY_SECONDS * 1000;
  return `${expires}.${mac(secret, userId, expires)}`;
}

export function verifyRecovery(value: string | undefined, userId: string, now = Date.now()) {
  const secret = process.env.RECOVERY_SECRET;
  if (!secret || !value) return false;
  const [expires, signature = ""] = value.split(".");
  if (!(Number(expires) > now)) return false;
  const expected = Buffer.from(mac(secret, userId, Number(expires)));
  const received = Buffer.from(signature);
  return received.length === expected.length && timingSafeEqual(received, expected);
}
