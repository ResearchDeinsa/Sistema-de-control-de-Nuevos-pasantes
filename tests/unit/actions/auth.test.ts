import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
}));

vi.mock("@/src/lib/supabase/server", () => ({
  createClient: mocks.createClient,
}));

import { login, signup } from "@/src/actions/auth";

describe("Acciones de autenticación con Supabase", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-key");
    mocks.createClient.mockResolvedValue({
      auth: {
        signInWithPassword: mocks.signInWithPassword,
        signUp: mocks.signUp,
      },
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("indica cuando falta la configuración de Supabase para iniciar sesión", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");

    await expect(
      login({ email: "persona@example.com", password: "clave-segura" }),
    ).resolves.toMatchObject({
      error: true,
      suscess: false,
      message: "Supabase no está configurado en las variables de entorno.",
    });
    expect(mocks.createClient).not.toHaveBeenCalled();
  });

  it("inicia sesión con las credenciales recibidas", async () => {
    const data = { user: { id: "pasante-1" }, session: { access_token: "token" } };
    const credentials = {
      email: "persona@example.com",
      password: "clave-segura",
    };
    mocks.signInWithPassword.mockResolvedValueOnce({ data, error: null });

    await expect(login(credentials)).resolves.toEqual({
      suscess: true,
      message: "Inicio de sesión exitoso",
      data,
    });
    expect(mocks.signInWithPassword).toHaveBeenCalledWith(credentials);
  });

  it("devuelve el error de Supabase cuando falla el inicio de sesión", async () => {
    mocks.signInWithPassword.mockResolvedValueOnce({
      data: null,
      error: { message: "Credenciales incorrectas" },
    });

    await expect(
      login({ email: "persona@example.com", password: "incorrecta" }),
    ).resolves.toMatchObject({
      error: true,
      suscess: false,
      message: "Credenciales incorrectas",
    });
  });

  it("indica cuando falta la configuración de Supabase para registrarse", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");

    await expect(
      signup({
        name: "Ana López",
        email: "persona@example.com",
        password: "clave-segura",
      }),
    ).resolves.toMatchObject({
      error: true,
      suscess: false,
      message: "Supabase no está configurado en las variables de entorno.",
    });
    expect(mocks.createClient).not.toHaveBeenCalled();
  });

  it("registra la cuenta y envía el nombre como metadato de usuario", async () => {
    const formData = {
      name: "Ana López",
      email: "persona@example.com",
      password: "clave-segura",
    };
    const data = { user: { id: "pasante-2" }, session: { access_token: "token" } };
    mocks.signUp.mockResolvedValueOnce({ data, error: null });

    await expect(signup(formData)).resolves.toEqual({
      suscess: true,
      message: "Registro exitoso",
      data,
    });
    expect(mocks.signUp).toHaveBeenCalledWith({
      email: formData.email,
      password: formData.password,
      options: {
        data: {
          name: formData.name,
          full_name: formData.name,
        },
      },
    });
  });

  it("devuelve el error de Supabase cuando falla el registro", async () => {
    mocks.signUp.mockResolvedValueOnce({
      data: null,
      error: { message: "Este correo ya está registrado." },
    });

    await expect(
      signup({
        name: "Ana López",
        email: "persona@example.com",
        password: "clave-segura",
      }),
    ).resolves.toMatchObject({
      error: true,
      suscess: false,
      message: "Este correo ya está registrado.",
    });
  });
});
