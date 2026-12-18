import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: {},
  signInWithEmailAndPassword: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  updateFirebaseProfile: vi.fn(),
  registerNewPasanteAndSync: vi.fn(),
}));

vi.mock("firebase/auth", () => ({
  signInWithEmailAndPassword: mocks.signInWithEmailAndPassword,
  createUserWithEmailAndPassword: mocks.createUserWithEmailAndPassword,
  updateProfile: mocks.updateFirebaseProfile,
  sendPasswordResetEmail: vi.fn(),
  signOut: vi.fn(),
  GoogleAuthProvider: class {
    setCustomParameters = vi.fn();
  },
  signInWithPopup: vi.fn(),
  signInWithRedirect: vi.fn(),
  getRedirectResult: vi.fn(),
}));

vi.mock("@/src/lib/firebase/config", () => ({ auth: mocks.auth }));

vi.mock("@/src/services/adminStateService", () => ({
  AdminStateService: {
    registerNewPasanteAndSync: mocks.registerNewPasanteAndSync,
  },
}));

import {
  loginWithFirebase,
  registerWithFirebase,
} from "@/src/lib/firebase/authService";

describe("Inicio de sesión y registro con Firebase", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("normaliza el correo antes de iniciar sesión", async () => {
    const user = {
      uid: "pasante-1",
      email: "persona@example.com",
      displayName: "Ana López",
    };
    mocks.signInWithEmailAndPassword.mockResolvedValueOnce({ user });

    const result = await loginWithFirebase(
      "  PERSONA@EXAMPLE.COM ",
      "clave-segura",
    );

    expect(mocks.signInWithEmailAndPassword).toHaveBeenCalledWith(
      mocks.auth,
      "persona@example.com",
      "clave-segura",
    );
    expect(result).toEqual({
      success: true,
      message: "Inicio de sesión exitoso",
      user,
    });
  });

  it.each(["auth/wrong-password", "auth/invalid-credential"])(
    "muestra un mensaje en español cuando Firebase devuelve %s",
    async (code) => {
      mocks.signInWithEmailAndPassword.mockRejectedValueOnce({ code });

      await expect(
        loginWithFirebase("persona@example.com", "incorrecta"),
      ).resolves.toEqual({
        success: false,
        message: "Correo o contraseña incorrectos.",
      });
    },
  );

  it("usa un mensaje genérico ante un código de error desconocido", async () => {
    mocks.signInWithEmailAndPassword.mockRejectedValueOnce({
      code: "auth/unrecognized-error",
    });

    await expect(
      loginWithFirebase("persona@example.com", "incorrecta"),
    ).resolves.toEqual({
      success: false,
      message: "Credenciales incorrectas o usuario no registrado.",
    });
  });

  it("normaliza el correo y actualiza el nombre al registrar", async () => {
    const user = { uid: "pasante-2", email: "persona@example.com" };
    mocks.createUserWithEmailAndPassword.mockResolvedValueOnce({ user });

    const result = await registerWithFirebase(
      "  Ana López  ",
      " PERSONA@EXAMPLE.COM ",
      "clave-segura",
    );

    expect(mocks.createUserWithEmailAndPassword).toHaveBeenCalledWith(
      mocks.auth,
      "persona@example.com",
      "clave-segura",
    );
    expect(mocks.updateFirebaseProfile).toHaveBeenCalledWith(user, {
      displayName: "Ana López",
    });
    expect(result).toEqual({
      success: true,
      message: "Registro exitoso en Firebase.",
      user,
    });
  });

  it.each([
    [
      "auth/email-already-in-use",
      "El correo ya está registrado. Inicia sesión en su lugar.",
    ],
    [
      "auth/weak-password",
      "La contraseña debe tener al menos 6 caracteres.",
    ],
  ])("rechaza el registro cuando Firebase devuelve %s", async (code, message) => {
    mocks.createUserWithEmailAndPassword.mockRejectedValueOnce({ code });

    await expect(
      registerWithFirebase("Ana López", "persona@example.com", "clave"),
    ).resolves.toMatchObject({
      success: false,
      code,
      message,
    });
  });
});
