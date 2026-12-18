import { createHash } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getAdminSession } from "@/src/lib/auth/adminSession";
import { createClient as createServerAuthClient } from "@/src/lib/supabase/server";
import { getLiveStateAsync } from "@/src/lib/state/liveStateStore";
import {
  AUTHORIZED_ADMIN_ACCOUNTS,
  type AdminRole,
} from "@/src/lib/auth/adminSession";
import type {
  LeaderUser,
  LiveAppState,
  PasanteUser,
  SuperAdminUser,
  UserRole,
} from "@/src/services/adminTypes";
import {
  INITIAL_DEPARTMENTS,
  isAllDepartmentsSector,
  normalizeFixedDepartment,
} from "@/src/services/adminTypes";

export const WEBCHAT_BUCKET = "webchat-files";

export class WebChatError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "WebChatError";
  }
}

export interface WebChatContact {
  email: string;
  name: string;
  role: UserRole;
  department: string;
  status: string;
}

export interface WebChatActor extends WebChatContact {
  id: string;
}

export interface WebChatContext {
  actor: WebChatActor;
  contacts: WebChatContact[];
  departments: string[];
  state: LiveAppState;
  db: SupabaseClient;
}

interface FirebaseLookupResponse {
  users?: Array<{
    localId?: string;
    email?: string;
    displayName?: string;
    disabled?: boolean;
  }>;
  error?: { message?: string };
}

interface CachedFirebaseIdentity {
  email: string;
  name: string;
  expiresAt: number;
}

interface DirectoryRecord extends WebChatContact {
  id: string;
}

let cachedDb: SupabaseClient | null = null;
const firebaseIdentityCache = new Map<string, CachedFirebaseIdentity>();

function normalizeEmail(value: string | null | undefined): string {
  return (value || "").trim().toLowerCase();
}

function buildDirectory(state: LiveAppState): DirectoryRecord[] {
  const users = new Map<string, DirectoryRecord>();
  const add = (
    record: PasanteUser | LeaderUser | SuperAdminUser,
    department: string,
  ) => {
    const email = normalizeEmail(record.email);
    if (!email || users.has(email)) return;
    const status =
      "status" in record
        ? record.status
        : "activo";
    if (status === "bloqueado") return;
    users.set(email, {
      id: record.id,
      email,
      name: record.name || email,
      role: record.role,
      department,
      status,
    });
  };

  for (const pasante of state.pasantes || []) {
    add(pasante, pasante.department || "Sin asignar");
  }
  for (const leader of state.leaders || []) {
    add(leader, leader.sector || "Sin asignar");
  }
  for (const admin of state.superAdmins || []) {
    add(admin, "Super Admin");
  }
  for (const [email, account] of Object.entries(AUTHORIZED_ADMIN_ACCOUNTS)) {
    const normalizedEmail = normalizeEmail(email);
    const existing = users.get(normalizedEmail);
    const registeredLeader =
      account.role === "lider"
        ? state.leaders?.find(
            (leader) => normalizeEmail(leader.email) === normalizedEmail,
          )
        : undefined;
    const registeredSuperAdmin =
      account.role === "superadmin"
        ? state.superAdmins?.find(
            (admin) => normalizeEmail(admin.email) === normalizedEmail,
          )
        : undefined;
    const registeredAdmin = registeredLeader || registeredSuperAdmin;
    users.set(normalizedEmail, {
      id: registeredAdmin?.id || existing?.id || normalizedEmail,
      email: normalizedEmail,
      name:
        registeredAdmin?.name ||
        (existing?.role === account.role ? existing.name : account.name),
      role: account.role,
      department:
        account.role === "lider"
          ? registeredLeader?.sector || "Todos"
          : "Super Admin",
      status: "activo",
    });
  }

  const roleOrder: Record<UserRole, number> = {
    pasante: 0,
    lider: 1,
    superadmin: 2,
  };
  return [...users.values()].sort(
    (a, b) =>
      roleOrder[a.role] - roleOrder[b.role] ||
      a.name.localeCompare(b.name, "es"),
  );
}

function createDbClient(): SupabaseClient {
  if (cachedDb) return cachedDb;
  const url = (
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    ""
  ).trim();
  const key = (
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ""
  ).trim();
  if (!url || !key) {
    throw new WebChatError(
      "WebChat necesita la URL de Supabase y una clave secreta configuradas en el servidor.",
      503,
    );
  }
  cachedDb = createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
  return cachedDb;
}

async function verifyFirebaseToken(
  token: string,
): Promise<CachedFirebaseIdentity> {
  if (token.length > 12_000) {
    throw new WebChatError("La sesión de WebChat no es válida.", 401);
  }
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const cached = firebaseIdentityCache.get(tokenHash);
  if (cached && cached.expiresAt > Date.now()) return cached;

  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) {
    throw new WebChatError(
      "Firebase Authentication no está configurado en el servidor.",
      503,
    );
  }

  let response: Response;
  try {
    response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: token }),
        cache: "no-store",
      },
    );
  } catch {
    throw new WebChatError(
      "No se pudo verificar la sesión de Firebase. Intenta de nuevo.",
      503,
    );
  }

  const result = (await response.json()) as FirebaseLookupResponse;
  const firebaseUser = result.users?.[0];
  if (!response.ok || !firebaseUser?.email || firebaseUser.disabled) {
    throw new WebChatError("Tu sesión de WebChat expiró. Vuelve a ingresar.", 401);
  }

  const identity = {
    email: normalizeEmail(firebaseUser.email),
    name: (firebaseUser.displayName || "").trim(),
    expiresAt: Date.now() + 5 * 60 * 1000,
  };
  if (firebaseIdentityCache.size > 500) firebaseIdentityCache.clear();
  firebaseIdentityCache.set(tokenHash, identity);
  return identity;
}

function createActor(
  email: string,
  name: string,
  requestedAdminRole: AdminRole | null,
  contacts: DirectoryRecord[],
): WebChatActor {
  const contact = contacts.find((user) => user.email === email);
  if (!contact) {
    throw new WebChatError(
      "Esta cuenta todavía no está registrada en el directorio de la plataforma.",
      403,
    );
  }
  if (requestedAdminRole && contact.role !== requestedAdminRole) {
    throw new WebChatError(
      "El rol de la sesión no coincide con el rol registrado.",
      403,
    );
  }
  if (contact.status === "bloqueado") {
    throw new WebChatError("Esta cuenta no puede usar WebChat.", 403);
  }
  return {
    ...contact,
    id: contact.id,
    name: contact.name || name || contact.email,
  };
}

export async function getWebChatContext(
  request: Request,
): Promise<WebChatContext> {
  const adminSession = await getAdminSession();
  let email = "";
  let name = "";
  let adminRole: AdminRole | null = null;

  const authorization = request.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length).trim()
    : "";
  if (token) {
    const identity = await verifyFirebaseToken(token);
    email = identity.email;
    name = identity.name;
  } else if (adminSession) {
    email = normalizeEmail(adminSession.email);
    name = adminSession.name;
    adminRole = adminSession.role;
  } else {
    const supabase = await createServerAuthClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user?.email) {
      throw new WebChatError("Inicia sesión para usar WebChat.", 401);
    }
    const metadata = (user.user_metadata || {}) as Record<string, unknown>;
    email = normalizeEmail(user.email);
    const fullName = metadata.full_name;
    const displayName = metadata.name;
    name =
      typeof fullName === "string" && fullName.trim()
        ? fullName.trim()
        : typeof displayName === "string"
          ? displayName.trim()
          : "";
  }

  const state = await getLiveStateAsync({ includeHeavy: false });
  const directory = buildDirectory(state);
  const actor = createActor(email, name, adminRole, directory);
  if (
    actor.role === "lider" &&
    actor.status !== "activo" &&
    !AUTHORIZED_ADMIN_ACCOUNTS[email]
  ) {
    throw new WebChatError(
      "Tu cuenta de líder todavía no tiene acceso activo a WebChat.",
      403,
    );
  }

  return {
    actor,
    contacts: directory.map(({ email: contactEmail, name: contactName, role, department, status }) => ({
      email: contactEmail,
      name: contactName,
      role,
      department,
      status,
    })),
    departments: [
      ...new Set(
        [...(state.departments || []), ...INITIAL_DEPARTMENTS]
          .map(normalizeFixedDepartment)
          .filter(
            (department) =>
              department &&
              !isAllDepartmentsSector(department) &&
              department.toLowerCase() !== "sin asignar",
          ),
      ),
    ],
    state,
    db: createDbClient(),
  };
}

export function getErrorResponse(error: unknown): Response {
  if (error instanceof WebChatError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  console.error("WebChat API failed.", error);
  return Response.json(
    { error: "No se pudo completar la operación de WebChat." },
    { status: 500 },
  );
}

export function throwIfSupabaseError(
  error: { code?: string; message: string } | null,
): void {
  if (!error) return;
  if (error.code === "42P01" || error.code === "PGRST205") {
    throw new WebChatError(
      "WebChat aún no está configurado en Supabase. Ejecuta el script supabase/webchat.sql.",
      503,
    );
  }
  throw new WebChatError("La base de datos de WebChat rechazó la operación.", 503);
}

export function requireString(
  value: unknown,
  label: string,
  maxLength = 4000,
): string {
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) {
    throw new WebChatError(`${label} es obligatorio y no debe exceder ${maxLength} caracteres.`, 400);
  }
  return value.trim();
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function normalizeWebChatEmail(value: string): string {
  return normalizeEmail(value);
}
