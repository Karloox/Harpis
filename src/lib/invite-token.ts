import { createHash, randomBytes } from "node:crypto";

/** The code goes only in the link; the database keeps its SHA-256 (migration 000005). */
export const newInviteToken = () => randomBytes(32).toString("base64url");
export const inviteHash = (token: string) => createHash("sha256").update(token).digest("hex");
