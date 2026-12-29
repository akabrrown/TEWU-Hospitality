import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { RoleName } from "./permissions";

export const SESSION_COOKIE_NAME = "tewu_session";
const STUDENT_TTL_SEC = 60 * 60 * 24 * 30; // 30 days
const STAFF_TTL_SEC = 60 * 60 * 8; // 8 hours

export interface SessionPayload {
  userId: string;
  role: RoleName;
  name: string;
  email: string;
  studentId?: string;
  sessionId: string;
  iat: number;
  exp: number;
}

function getSigningSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 32) return configured;

  // Fail closed in hosted/production/live deployments to avoid a known shared secret.
  const isHosted = process.env.VERCEL === "1" || process.env.NODE_ENV === "production";
  if (isHosted) {
    throw new Error("SESSION_SECRET must be set to a random value of at least 32 characters.");
  }

  // Local development / tests only.
  return "tewu-hms-dev-session-secret-change-in-production-32bytes";
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function scryptAsync(password: string, salt: string, keylen: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, keylen, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

export async function hashPasswordAsync(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = await scryptAsync(password, salt, 64);
  return `${salt}:${derived.toString("hex")}`;
}

export async function verifyPasswordAsync(password: string, storedHash: string): Promise<boolean> {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, "hex");
  if (keyBuf.length !== 64) return false;
  const derived = await scryptAsync(password, salt, 64);
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function signSessionToken(
  data: Omit<SessionPayload, "iat" | "exp" | "sessionId">
): string {
  const now = Math.floor(Date.now() / 1000);
  const ttl = data.role === "student" ? STUDENT_TTL_SEC : STAFF_TTL_SEC;
  const payload: SessionPayload = {
    ...data,
    sessionId: crypto.randomUUID(),
    iat: now,
    exp: now + ttl,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

const KNOWN_ROLES = new Set(["student", "porter", "manager", "owner", "laundry_staff", "super_admin"]);

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  let expected: string;
  try {
    expected = crypto
      .createHmac("sha256", getSigningSecret())
      .update(encoded)
      .digest("base64url");
  } catch {
    return null;
  }
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;
    if (
      !parsed ||
      typeof parsed.userId !== "string" ||
      typeof parsed.email !== "string" ||
      typeof parsed.name !== "string" ||
      !KNOWN_ROLES.has(parsed.role) ||
      typeof parsed.exp !== "number" ||
      typeof parsed.iat !== "number"
    ) {
      return null;
    }
    if (parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getServerSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

// Account lockout state: 5 failed attempts locks for 15 minutes
const failedAttempts = new Map<string, { count: number; lockedUntil: number }>();

function pruneFailedAttempts(now: number) {
  if (failedAttempts.size < 500) return;
  for (const [k, v] of failedAttempts) {
    if (v.lockedUntil <= now && v.count < 5) failedAttempts.delete(k);
    if (v.lockedUntil > 0 && v.lockedUntil <= now - 60 * 60 * 1000) failedAttempts.delete(k);
  }
}

export function checkLockout(identifier: string): { locked: boolean; retryAfterSec: number } {
  const key = identifier.toLowerCase().trim();
  const entry = failedAttempts.get(key);
  if (!entry) return { locked: false, retryAfterSec: 0 };
  const now = Date.now();
  if (entry.lockedUntil > now) {
    return {
      locked: true,
      retryAfterSec: Math.ceil((entry.lockedUntil - now) / 1000),
    };
  }
  return { locked: false, retryAfterSec: 0 };
}

export function recordFailedLogin(identifier: string): { lockedNow: boolean; attempts: number } {
  const key = identifier.toLowerCase().trim();
  const now = Date.now();
  pruneFailedAttempts(now);
  const prev = failedAttempts.get(key);
  const count = (prev && prev.lockedUntil <= now ? prev.count : 0) + 1;
  const lockedUntil = count >= 5 ? now + 15 * 60 * 1000 : 0;
  failedAttempts.set(key, { count, lockedUntil });
  return { lockedNow: lockedUntil > now, attempts: count };
}

export function clearFailedLogins(identifier: string): void {
  failedAttempts.delete(identifier.toLowerCase().trim());
}
