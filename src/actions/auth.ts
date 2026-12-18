"use server";

import { createClient } from "@/src/lib/supabase/server";

function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );
}

export async function login(formData: { email: string; password: string }) {
  if (!isSupabaseConfigured()) {
    return {
      error: true,
      suscess: false,
      message: "Supabase no está configurado en las variables de entorno.",
    };
  }

  try {
    const supabase = await createClient();
    const { error, data } = await supabase.auth.signInWithPassword(formData);

    if (error) {
      return {
        error: true,
        suscess: false,
        message: error.message,
      };
    }
    return {
      suscess: true,
      message: "Inicio de sesión exitoso",
      data: data,
    };
  } catch (err) {
    return {
      error: true,
      suscess: false,
      message: err instanceof Error ? err.message : "Error al conectar con Supabase.",
    };
  }
}

export async function signup(formData: {
  name: string;
  email: string;
  password: string;
}) {
  if (!isSupabaseConfigured()) {
    return {
      error: true,
      suscess: false,
      message: "Supabase no está configurado en las variables de entorno.",
    };
  }

  try {
    const supabase = await createClient();
    const { error, data } = await supabase.auth.signUp({
      email: formData.email,
      password: formData.password,
      options: {
        data: {
          name: formData.name,
          full_name: formData.name,
        },
      },
    });

    if (error) {
      return {
        error: true,
        suscess: false,
        message: error.message,
      };
    }

    return {
      suscess: true,
      message: "Registro exitoso",
      data: data,
    };
  } catch (err) {
    return {
      error: true,
      suscess: false,
      message: err instanceof Error ? err.message : "Error al conectar con Supabase.",
    };
  }
}

export async function forgotPassword(email: string) {
  if (!isSupabaseConfigured()) {
    return {
      error: true,
      suscess: false,
      message: "Supabase no está configurado en las variables de entorno.",
    };
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email);

    if (error) {
      return {
        error: true,
        suscess: false,
        message: error.message,
      };
    }

    return {
      suscess: true,
      message: "Instrucciones para restablecer la contraseña enviadas",
    };
  } catch (err) {
    return {
      error: true,
      suscess: false,
      message: err instanceof Error ? err.message : "Error al conectar con Supabase.",
    };
  }
}
