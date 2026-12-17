"use server";

import { cookies } from "next/headers";
import {
  ADMIN_SESSION_COOKIE,
  AdminRole,
  AUTHORIZED_ADMIN_ACCOUNTS,
  createAdminSessionToken,
  LEADER_REGISTRATION_CODE,
} from "@/src/lib/auth/adminSession";
import {
  applyLiveActionAsync,
  getLiveStateAsync,
} from "@/src/lib/state/liveStateStore";

interface FirebaseLookupResponse {
  users?: Array<{
    localId?: string;
    email?: string;
    disabled?: boolean;
  }>;
  error?: {
    message?: string;
  };
}

export async function verifyAndCreateAdminSession(input: {
  idToken: string;
  requestedRole: AdminRole;
}): Promise<{
  success: boolean;
  message: string;
  redirectTo?: string;
}> {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) {
    return {
      success: false,
      message: "Firebase Authentication no está configurado en el servidor.",
    };
  }

  if (!input.idToken) {
    return {
      success: false,
      message: "Token de autenticación inválido.",
    };
  }

  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: input.idToken }),
        cache: "no-store",
      }
    );

    const data = (await res.json()) as FirebaseLookupResponse;
    const fbUser = data.users?.[0];

    if (!res.ok || !fbUser?.email || fbUser.disabled) {
      return {
        success: false,
        message: "No se pudo verificar la sesión en Firebase.",
      };
    }

    const email = fbUser.email.trim().toLowerCase();
    let account = AUTHORIZED_ADMIN_ACCOUNTS[email];

    if (!account && input.requestedRole === "lider") {
      const liveState = await getLiveStateAsync({ includeHeavy: false });
      const liveLeader = liveState.leaders.find(
        (l) => l.email.toLowerCase() === email
      );
      if (liveLeader) {
        account = {
          role: "lider",
          name: liveLeader.name,
        };
      }
    }

    if (!account) {
      return {
        success: false,
        message:
          "Esta cuenta no tiene permisos administrativos de Supervisor o Super Admin.",
      };
    }

    if (account.role !== input.requestedRole) {
      return {
        success: false,
        message:
          account.role === "superadmin"
            ? "Esta cuenta pertenece al rol Super Admin. Cambia a la pestaña Super Admin para ingresar."
            : "Esta cuenta pertenece al rol Supervisor. Cambia a la pestaña Supervisor para ingresar.",
      };
    }

    const exp = Date.now() + 1000 * 60 * 60 * 12; // 12 horas
    const token = createAdminSessionToken({
      email,
      role: account.role,
      name: account.name,
      exp,
    });

    const cookieStore = await cookies();
    cookieStore.set(ADMIN_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });

    return {
      success: true,
      message: "Sesión verificada.",
      redirectTo: account.role === "superadmin" ? "/superadmin" : "/lider",
    };
  } catch (err) {
    return {
      success: false,
      message:
        err instanceof Error
          ? err.message
          : "Error de comunicación al validar la sesión.",
    };
  }
}

export async function validateLeaderRegistrationCode(
  accessCode: string
): Promise<{ valid: boolean; message: string }> {
  if (accessCode.trim() !== LEADER_REGISTRATION_CODE) {
    return {
      valid: false,
      message:
        "Contraseña institucional de líderes incorrecta. Debes ingresar la clave oficial para registrarte como supervisor.",
    };
  }
  return { valid: true, message: "Clave institucional válida." };
}

export async function registerLeaderWithCodeAction(input: {
  idToken: string;
  name: string;
  accessCode: string;
}): Promise<{
  success: boolean;
  message: string;
  redirectTo?: string;
}> {
  if (input.accessCode.trim() !== LEADER_REGISTRATION_CODE) {
    return {
      success: false,
      message:
        "Contraseña institucional de líderes incorrecta. No es posible registrarte como supervisor.",
    };
  }

  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey || !input.idToken) {
    return {
      success: false,
      message: "No se pudo validar tu registro en Firebase.",
    };
  }

  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: input.idToken }),
        cache: "no-store",
      }
    );

    const data = (await res.json()) as FirebaseLookupResponse;
    const fbUser = data.users?.[0];
    if (!res.ok || !fbUser?.email || fbUser.disabled) {
      return {
        success: false,
        message: "No se pudo verificar la cuenta recién creada en Firebase.",
      };
    }

    const email = fbUser.email.trim().toLowerCase();
    const displayName =
      input.name.trim() || email.split("@")[0] || "Supervisor";

    const updatedState = await applyLiveActionAsync({
      type: "register_leader",
      name: displayName,
      email,
    });
    const persistedLeader = updatedState.leaders.find(
      (l) => l.email.toLowerCase() === email
    );
    if (!persistedLeader) {
      return {
        success: false,
        message:
          "No se pudo guardar el registro del supervisor en la base de datos. Intenta nuevamente.",
      };
    }

    const exp = Date.now() + 1000 * 60 * 60 * 12;
    const token = createAdminSessionToken({
      email,
      role: "lider",
      name: displayName,
      exp,
    });

    const cookieStore = await cookies();
    cookieStore.set(ADMIN_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });

    return {
      success: true,
      message:
        "Registro completado. Espera a que el Super Admin te dé permisos y te asigne un departamento.",
      redirectTo: "/lider",
    };
  } catch (err) {
    return {
      success: false,
      message:
        err instanceof Error
          ? err.message
          : "Error registrando la cuenta de supervisor.",
    };
  }
}

export async function signOutAdminSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_SESSION_COOKIE);
}
