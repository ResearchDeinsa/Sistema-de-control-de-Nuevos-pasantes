import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut as firebaseSignOut,
  updateProfile as updateFirebaseProfile,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
} from "firebase/auth";
import { auth } from "./config";
import type { UserProfile } from "@/src/services/profileService";
import { AdminStateService } from "@/src/services/adminStateService";

export const SECRET_LEADER_ACCOUNT = {
  email: "ingenieros2026@gmail.com",
  password: "admin12345",
  profile: {
    id: "usr_admin_ingenieros2026",
    firstName: "Equipo Ingenieros",
    lastName: "R&D Deinsa",
    email: "ingenieros2026@gmail.com",
    role: "Líder de Ingeniería / Supervisor R&D",
    department: "Research and Developer",
    githubHandle: "deinsaglobal-lead",
    phone: "+506 2200 0000",
    bio: "Supervisión técnica de proyectos en creación (CRM, Plataforma de Pasantes) y evaluación de progreso R&D.",
  } as UserProfile,
};

export async function loginWithFirebase(
  email: string,
  pass: string
): Promise<{
  success: boolean;
  message: string;
  isSecretLeader?: boolean;
  user?: { uid: string; email: string | null; displayName: string | null };
}> {
  const cleanEmail = email.trim().toLowerCase();

  // Validación de cuenta secreta de líder R&D
  if (
    cleanEmail === SECRET_LEADER_ACCOUNT.email.toLowerCase() &&
    pass === SECRET_LEADER_ACCOUNT.password
  ) {
    await signOutFirebase();

    if (typeof window !== "undefined") {
      localStorage.removeItem("deinsa_admin_current_user_email");
      localStorage.setItem("deinsa_lap_current_user_id", SECRET_LEADER_ACCOUNT.profile.id);
      localStorage.setItem("deinsa_lap_current_user_email", SECRET_LEADER_ACCOUNT.email);
      window.dispatchEvent(new Event("deinsa_appearance_identity_changed"));
      localStorage.setItem(
        `deinsa_lap_${SECRET_LEADER_ACCOUNT.profile.id}_profile_v1`,
        JSON.stringify(SECRET_LEADER_ACCOUNT.profile)
      );

      const allModuleIds = [
        "mod-1-github",
        "mod-2-react-nextjs",
        "mod-3-nodejs-express",
        "mod-4-supabase-firebase",
        "mod-5-notion",
        "mod-6-make",
        "mod-7-n8n",
        "mod-8-ia-gemini",
      ];
      localStorage.setItem(
        `deinsa_lap_${SECRET_LEADER_ACCOUNT.profile.id}_progress_v1`,
        JSON.stringify({
          completedModuleIds: allModuleIds,
          completedLessonIds: {
            "mod-1-github": ["gh-l1", "gh-l2", "gh-l3"],
            "mod-2-react-nextjs": ["rn-l1", "rn-l2", "rn-l3"],
            "mod-3-nodejs-express": ["ne-l1", "ne-l2", "ne-l3"],
            "mod-4-supabase-firebase": ["sf-l1", "sf-l2", "sf-l3"],
            "mod-5-notion": ["nt-l1", "nt-l2"],
            "mod-6-make": ["mk-l1", "mk-l2"],
            "mod-7-n8n": ["n8n-l1", "n8n-l2"],
            "mod-8-ia-gemini": ["ai-l1", "ai-l2"],
          },
          quizPassedIds: allModuleIds,
          watchedVideoIds: allModuleIds,
          watchedShortVideoIds: allModuleIds,
          evidenceByModule: allModuleIds.reduce((acc, id) => {
            acc[id] = {
              urlOrNote: "Acreditado oficialmente por Supervisión de Ingeniería R&D Deinsa Global.",
              checklistDone: [true, true, true],
              submittedAt: new Date().toISOString(),
            };
            return acc;
          }, {} as Record<string, { urlOrNote: string; checklistDone: boolean[]; submittedAt: string }>),
          completedAllAt: new Date().toISOString(),
          streakDays: 8,
        })
      );
    }

    return {
      success: true,
      isSecretLeader: true,
      message: "Acceso concedido como Líder de Ingeniería R&D.",
      user: {
        uid: SECRET_LEADER_ACCOUNT.profile.id,
        email: SECRET_LEADER_ACCOUNT.email,
        displayName: `${SECRET_LEADER_ACCOUNT.profile.firstName} ${SECRET_LEADER_ACCOUNT.profile.lastName}`,
      },
    };
  }

  // Autenticación estándar con Firebase Auth
  try {
    const cred = await signInWithEmailAndPassword(auth, cleanEmail, pass);
    if (typeof window !== "undefined") {
      localStorage.removeItem("deinsa_admin_current_user_email");
      localStorage.setItem("deinsa_lap_current_user_id", cred.user.uid);
      localStorage.setItem("deinsa_lap_current_user_email", cleanEmail);
      window.dispatchEvent(new Event("deinsa_appearance_identity_changed"));

      const existingKey = `deinsa_lap_${cred.user.uid}_profile_v1`;
      const existing = localStorage.getItem(existingKey);
      if (!existing) {
        const displayName = cred.user.displayName || "";
        const nameParts = displayName.trim().split(" ");
        const firstName = nameParts[0] || cleanEmail.split("@")[0] || "Pasante";
        const lastName = nameParts.slice(1).join(" ") || "Deinsa";

        const newProfile: UserProfile = {
          id: cred.user.uid,
          firstName,
          lastName,
          email: cleanEmail,
          role: "Pasante Técnico",
          department: "Research & Development",
          githubHandle: "",
          phone: "",
          bio: "Pasante del Leadership Acceleration Program en Deinsa Global.",
        };
        localStorage.setItem(existingKey, JSON.stringify(newProfile));
      }

      await AdminStateService.registerNewPasanteAndSync(
        cred.user.displayName || cleanEmail.split("@")[0] || "Pasante",
        cleanEmail
      );
    }
    return {
      success: true,
      message: "Inicio de sesión exitoso",
      user: {
        uid: cred.user.uid,
        email: cred.user.email,
        displayName: cred.user.displayName,
      },
    };
  } catch (err: unknown) {
    const error = err as { code?: string; message?: string };
    console.error("Firebase Login Error:", err);
    let msg = "Credenciales incorrectas o usuario no registrado.";

    if (error.code === "auth/invalid-credential" || error.code === "auth/wrong-password") {
      msg = "Correo o contraseña incorrectos.";
    } else if (error.code === "auth/user-not-found") {
      msg = "No existe una cuenta registrada con este correo.";
    } else if (error.code === "auth/invalid-email") {
      msg = "El formato del correo electrónico ingresado no es válido.";
    } else if (error.code === "auth/user-disabled") {
      msg = "Esta cuenta de usuario ha sido deshabilitada.";
    } else if (error.code === "auth/too-many-requests") {
      msg = "Demasiados intentos fallidos. Por favor, intenta de nuevo más tarde.";
    } else if (error.code === "auth/network-request-failed") {
      msg = "Error de conexión de red con los servidores de Firebase.";
    } else if (error.code === "auth/unauthorized-domain") {
      msg = "Dominio no autorizado en Firebase. Agrega tu dominio en Firebase Console > Authentication > Configuración > Dominios autorizados.";
    } else if (error.message) {
      msg = `Error de autenticación (${error.code || "error"}): ${error.message}`;
    }

    return {
      success: false,
      message: msg,
    };
  }
}

export async function loginWithGoogle(): Promise<{
  success: boolean;
  redirecting?: boolean;
  message: string;
  user?: { uid: string; email: string | null; displayName: string | null };
}> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  try {
    const cred = await signInWithPopup(auth, provider);

    if (typeof window !== "undefined") {
      const cleanEmail = (cred.user.email || "").trim().toLowerCase();
      localStorage.removeItem("deinsa_admin_current_user_email");
      localStorage.setItem("deinsa_lap_current_user_id", cred.user.uid);
      if (cleanEmail) {
        localStorage.setItem("deinsa_lap_current_user_email", cleanEmail);
      }
      window.dispatchEvent(new Event("deinsa_appearance_identity_changed"));
      const displayName = cred.user.displayName || "";
      const nameParts = displayName.trim().split(" ");
      const firstName = nameParts[0] || "Pasante";
      const lastName = nameParts.slice(1).join(" ") || "Deinsa";

      const existingKey = `deinsa_lap_${cred.user.uid}_profile_v1`;
      const existing = localStorage.getItem(existingKey);
      if (!existing) {
        const newProfile: UserProfile = {
          id: cred.user.uid,
          firstName,
          lastName,
          email: cred.user.email || "",
          role: "Pasante Técnico",
          department: "Research & Development",
          githubHandle: "",
          phone: "",
          bio: "Pasante del Leadership Acceleration Program en Deinsa Global.",
        };
        localStorage.setItem(existingKey, JSON.stringify(newProfile));
      }

      if (cleanEmail) {
        await AdminStateService.registerNewPasanteAndSync(
          displayName || cleanEmail.split("@")[0] || "Pasante",
          cleanEmail
        );
      }
    }

    return {
      success: true,
      message: "Inicio de sesión exitoso con Google.",
      user: {
        uid: cred.user.uid,
        email: cred.user.email,
        displayName: cred.user.displayName,
      },
    };
  } catch (err: unknown) {
    const error = err as { code?: string; message?: string };
    console.error("Firebase Google Auth Error:", err);
    if (
      error.code === "auth/popup-blocked" ||
      error.code === "auth/operation-not-supported-in-this-environment"
    ) {
      try {
        await signInWithRedirect(auth, provider);
        return {
          success: false,
          redirecting: true,
          message: "Redirigiendo a Google para completar el acceso...",
        };
      } catch {
        // fallback to popup-blocked message
      }
    }
    let msg = "No fue posible iniciar sesión con Google.";
    if (error.code === "auth/unauthorized-domain") {
      msg = "Dominio no autorizado en Firebase (auth/unauthorized-domain). Asegúrate de acceder desde http://localhost:3000 o añade tu dominio/IP en Firebase Console > Authentication > Configuración > Dominios autorizados.";
    } else if (error.code === "auth/popup-closed-by-user") {
      msg = "Ventana de autenticación cerrada antes de completar.";
    } else if (error.code === "auth/cancelled-popup-request") {
      msg = "Operación cancelada por otra ventana emergente activa.";
    } else if (error.code === "auth/popup-blocked") {
      msg = "El navegador bloqueó la ventana emergente de Google. Por favor, permite pop-ups para este sitio.";
    } else if (error.code === "auth/operation-not-allowed") {
      msg = "El proveedor de Google aún no está habilitado en la consola de Firebase Authentication.";
    } else if (error.code === "auth/account-exists-with-different-credential") {
      msg = "Ya existe una cuenta con este correo pero con otro método de acceso (contraseña u otro).";
    } else if (error.code === "auth/network-request-failed") {
      msg = "Error de conexión de red con los servidores de Google/Firebase.";
    } else if (error.message) {
      msg = `Error de autenticación Google (${error.code || "error"}): ${error.message}`;
    }
    return {
      success: false,
      message: msg,
    };
  }
}

export async function completeGoogleRedirectResult(): Promise<{
  success: boolean;
  user?: { uid: string; email: string | null; displayName: string | null };
}> {
  try {
    const cred = await getRedirectResult(auth);
    if (!cred?.user?.email) {
      return { success: false };
    }
    const cleanEmail = cred.user.email.trim().toLowerCase();
    if (typeof window !== "undefined") {
      localStorage.removeItem("deinsa_admin_current_user_email");
      localStorage.setItem("deinsa_lap_current_user_id", cred.user.uid);
      localStorage.setItem("deinsa_lap_current_user_email", cleanEmail);
      window.dispatchEvent(new Event("deinsa_appearance_identity_changed"));
      const displayName = cred.user.displayName || "";
      const nameParts = displayName.trim().split(" ");
      const firstName = nameParts[0] || "Pasante";
      const lastName = nameParts.slice(1).join(" ") || "Deinsa";
      const existingKey = `deinsa_lap_${cred.user.uid}_profile_v1`;
      if (!localStorage.getItem(existingKey)) {
        const newProfile: UserProfile = {
          id: cred.user.uid,
          firstName,
          lastName,
          email: cleanEmail,
          role: "Pasante Técnico",
          department: "Research & Development",
          githubHandle: "",
          phone: "",
          bio: "Pasante del Leadership Acceleration Program en Deinsa Global.",
        };
        localStorage.setItem(existingKey, JSON.stringify(newProfile));
      }
      await AdminStateService.registerNewPasanteAndSync(
        displayName || cleanEmail.split("@")[0] || "Pasante",
        cleanEmail
      );
    }
    return {
      success: true,
      user: {
        uid: cred.user.uid,
        email: cred.user.email,
        displayName: cred.user.displayName,
      },
    };
  } catch {
    return { success: false };
  }
}

export async function registerWithFirebase(
  name: string,
  email: string,
  pass: string
): Promise<{
  success: boolean;
  code?: string;
  message: string;
  user?: { uid: string; email: string | null };
}> {
  try {
    const cleanEmail = email.trim().toLowerCase();
    const cred = await createUserWithEmailAndPassword(auth, cleanEmail, pass);

    if (name.trim() && cred.user) {
      await updateFirebaseProfile(cred.user, { displayName: name.trim() });
    }

    if (typeof window !== "undefined") {
      localStorage.removeItem("deinsa_admin_current_user_email");
      localStorage.setItem("deinsa_lap_current_user_id", cred.user.uid);
      localStorage.setItem("deinsa_lap_current_user_email", cleanEmail);
      window.dispatchEvent(new Event("deinsa_appearance_identity_changed"));
      const nameParts = name.trim().split(" ");
      const firstName = nameParts[0] || "Pasante";
      const lastName = nameParts.slice(1).join(" ") || "Deinsa";

      const newProfile: UserProfile = {
        id: cred.user.uid,
        firstName,
        lastName,
        email: cleanEmail,
        role: "Pasante Técnico",
        department: "Research & Development",
        githubHandle: "",
        phone: "",
        bio: "Pasante del Leadership Acceleration Program en Deinsa Global.",
      };

      localStorage.setItem(
        `deinsa_lap_${cred.user.uid}_profile_v1`,
        JSON.stringify(newProfile)
      );
    }

    return {
      success: true,
      message: "Registro exitoso en Firebase.",
      user: {
        uid: cred.user.uid,
        email: cred.user.email,
      },
    };
  } catch (err: unknown) {
    const error = err as { code?: string; message?: string };
    console.error("Firebase Register Error:", err);
    let msg = "No fue posible completar el registro.";
    if (error.code === "auth/email-already-in-use") {
      msg = "El correo ya está registrado. Inicia sesión en su lugar.";
    } else if (error.code === "auth/weak-password") {
      msg = "La contraseña debe tener al menos 6 caracteres.";
    } else if (error.code === "auth/invalid-email") {
      msg = "El formato del correo es inválido.";
    } else if (error.code === "auth/operation-not-allowed") {
      msg = "El registro con correo y contraseña no está habilitado en Firebase Authentication.";
    } else if (error.code === "auth/network-request-failed") {
      msg = "Error de conexión de red con los servidores de Firebase.";
    } else if (error.message) {
      msg = `Error de registro (${error.code || "error"}): ${error.message}`;
    }
    return {
      success: false,
      code: error.code,
      message: msg,
    };
  }
}

export async function resetPasswordWithFirebase(
  email: string
): Promise<{ success: boolean; message: string }> {
  try {
    const cleanEmail = email.trim().toLowerCase();
    await sendPasswordResetEmail(auth, cleanEmail);
    return {
      success: true,
      message: "Correo de restablecimiento enviado a través de Firebase.",
    };
  } catch (err: unknown) {
    const error = err as { code?: string; message?: string };
    console.error("Firebase Reset Password Error:", err);
    let msg = "No fue posible enviar el correo de recuperación.";
    if (error.code === "auth/user-not-found") {
      msg = "No existe una cuenta con ese correo.";
    } else if (error.code === "auth/invalid-email") {
      msg = "El formato del correo electrónico ingresado no es válido.";
    } else if (error.message) {
      msg = `Error (${error.code || "error"}): ${error.message}`;
    }
    return {
      success: false,
      message: msg,
    };
  }
}

export async function signOutFirebase(): Promise<void> {
  try {
    await firebaseSignOut(auth);
  } catch {
    // Si no estaba autenticado en Firebase, no bloquear
  }
}

export async function signInAdminWithFirebase(
  email: string,
  pass: string
): Promise<{
  success: boolean;
  message: string;
  idToken?: string;
}> {
  const cleanEmail = email.trim().toLowerCase();
  try {
    const cred = await signInWithEmailAndPassword(auth, cleanEmail, pass);
    const idToken = await cred.user.getIdToken();
    return {
      success: true,
      message: "Credenciales verificadas en Firebase.",
      idToken,
    };
  } catch (err: unknown) {
    const error = err as { code?: string; message?: string };
    let msg = "Correo o contraseña incorrectos.";
    if (error.code === "auth/invalid-credential" || error.code === "auth/wrong-password") {
      msg = "Correo o contraseña incorrectos.";
    } else if (error.code === "auth/user-not-found") {
      msg = "No existe una cuenta registrada con este correo.";
    } else if (error.code === "auth/invalid-email") {
      msg = "El formato del correo electrónico ingresado no es válido.";
    } else if (error.code === "auth/user-disabled") {
      msg = "Esta cuenta de usuario ha sido deshabilitada.";
    } else if (error.code === "auth/too-many-requests") {
      msg = "Demasiados intentos fallidos. Por favor, intenta de nuevo más tarde.";
    } else if (error.code === "auth/network-request-failed") {
      msg = "Error de conexión de red con los servidores de Firebase.";
    } else if (error.message) {
      msg = `Error de autenticación (${error.code || "error"}): ${error.message}`;
    }
    return { success: false, message: msg };
  }
}

export async function registerAdminWithFirebase(
  email: string,
  pass: string,
  name: string
): Promise<{
  success: boolean;
  code?: string;
  message: string;
  idToken?: string;
}> {
  const cleanEmail = email.trim().toLowerCase();
  try {
    const cred = await createUserWithEmailAndPassword(auth, cleanEmail, pass);
    if (name.trim()) {
      await updateFirebaseProfile(cred.user, { displayName: name.trim() });
    }
    const idToken = await cred.user.getIdToken();
    return {
      success: true,
      message: "Cuenta de supervisor creada en Firebase.",
      idToken,
    };
  } catch (err: unknown) {
    const error = err as { code?: string; message?: string };
    let msg = "No se pudo crear la cuenta de supervisor.";
    if (error.code === "auth/email-already-in-use") {
      msg = "Ya existe una cuenta registrada con este correo.";
    } else if (error.code === "auth/weak-password") {
      msg = "La contraseña personal debe tener al menos 6 caracteres.";
    } else if (error.code === "auth/invalid-email") {
      msg = "El formato del correo electrónico no es válido.";
    } else if (error.message) {
      msg = `Error (${error.code || "error"}): ${error.message}`;
    }
    return { success: false, code: error.code, message: msg };
  }
}

export async function signInAdminWithGoogle(): Promise<{
  success: boolean;
  message: string;
  idToken?: string;
}> {
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const cred = await signInWithPopup(auth, provider);
    const idToken = await cred.user.getIdToken();
    return {
      success: true,
      message: "Cuenta de Google autenticada.",
      idToken,
    };
  } catch (err: unknown) {
    const error = err as { code?: string; message?: string };
    let msg = "No fue posible iniciar sesión con Google.";
    if (error.code === "auth/popup-closed-by-user") {
      msg = "Ventana de autenticación cerrada antes de completar.";
    } else if (error.code === "auth/popup-blocked") {
      msg = "El navegador bloqueó la ventana emergente de Google.";
    } else if (error.message) {
      msg = `Error de autenticación Google (${error.code || "error"}): ${error.message}`;
    }
    return { success: false, message: msg };
  }
}
