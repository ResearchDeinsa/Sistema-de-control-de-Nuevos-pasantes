import crypto from "crypto";
import { cookies } from "next/headers";

export type AdminRole = "lider" | "superadmin";

export interface AdminSessionPayload {
  email: string;
  role: AdminRole;
  name: string;
  exp: number;
}

export const ADMIN_SESSION_COOKIE = "deinsa_admin_session";
export const LEADER_REGISTRATION_CODE = "lideresDeinsaGlobal";

export const AUTHORIZED_ADMIN_ACCOUNTS: Record<
  string,
  { role: AdminRole; name: string }
> = {
  "supervisor@gmail.com": {
    role: "lider",
    name: "Supervisor R&D",
  },
  "superadmin@gmail.com": {
    role: "superadmin",
    name: "Super Admin R&D",
  },
};

function getSessionSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    "deinsa-global-admin-session-secret"
  );
}

export function createAdminSessionToken(payload: AdminSessionPayload): string {
  const data = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(data)
    .digest("base64url");
  return `${data}.${sig}`;
}

export function verifyAdminSessionToken(
  token: string | undefined
): AdminSessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(data)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(data, "base64url").toString("utf8")
    ) as AdminSessionPayload;

    if (!parsed.email || !parsed.role || !parsed.exp) return null;
    if (Date.now() > parsed.exp) return null;

    return parsed;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  return verifyAdminSessionToken(token);
}
