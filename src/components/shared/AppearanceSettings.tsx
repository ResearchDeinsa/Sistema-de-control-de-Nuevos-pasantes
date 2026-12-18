"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Moon, Palette, Sun } from "lucide-react";
import {
  type AppearanceTheme,
  usePlatformAppearance,
} from "./PlatformAppearanceProvider";

const appearanceOptions: {
  theme: AppearanceTheme;
  title: string;
  description: string;
  icon: typeof Palette;
  previewLabel: string;
}[] = [
  {
    theme: "classic",
    title: "Clásica",
    description: "Conserva los colores actuales de Deinsa.",
    icon: Palette,
    previewLabel: "Colores actuales",
  },
  {
    theme: "light",
    title: "Clara",
    description: "Fondos claros, texto oscuro y acentos Deinsa.",
    icon: Sun,
    previewLabel: "Apariencia clara",
  },
  {
    theme: "dark",
    title: "Oscura",
    description: "Negros profundos con texto claro y acentos Deinsa.",
    icon: Moon,
    previewLabel: "Apariencia oscura",
  },
];

function ThemePreview({ theme }: { theme: AppearanceTheme }) {
  return (
    <div
      className="appearance-preview"
      data-preview-theme={theme}
      aria-hidden="true"
    >
      <div className="appearance-preview-sidebar">
        <span className="appearance-preview-brand" />
        <span className="appearance-preview-nav appearance-preview-nav-active" />
        <span className="appearance-preview-nav" />
        <span className="appearance-preview-nav" />
      </div>
      <div className="appearance-preview-content">
        <div className="appearance-preview-topbar">
          <span />
          <span />
        </div>
        <div className="appearance-preview-heading" />
        <div className="appearance-preview-card">
          <span className="appearance-preview-card-title" />
          <span className="appearance-preview-card-line" />
          <span className="appearance-preview-card-line appearance-preview-card-line-short" />
        </div>
      </div>
    </div>
  );
}

export function AppearanceSettings() {
  const router = useRouter();
  const { appearanceTheme, setAppearanceTheme } = usePlatformAppearance();
  const [saveError, setSaveError] = useState(false);

  function chooseTheme(theme: AppearanceTheme) {
    setSaveError(!setAppearanceTheme(theme));
  }

  return (
    <main className="appearance-settings mx-auto min-h-screen w-full max-w-7xl px-5 py-8 sm:px-8 lg:px-12 lg:py-12">
      <button
        type="button"
        onClick={() => router.back()}
        className="mb-8 inline-flex items-center gap-2 rounded-xl px-2 py-1 text-sm font-semibold text-[var(--platform-muted)] transition-colors hover:text-[var(--platform-text)]"
      >
        <ArrowLeft size={17} aria-hidden="true" />
        Volver al panel
      </button>

      <header className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#F05A28]/10 text-[#F05A28]">
          <Palette size={25} aria-hidden="true" />
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#F05A28]">
            Personaliza tu espacio
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[var(--platform-text)] sm:text-4xl">
            Apariencia de la plataforma
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--platform-muted)]">
            Selecciona una paleta para toda la plataforma. El cambio se aplica
            al instante a las vistas de pasante, líder y Super Admin.
          </p>
        </div>
      </header>

      <section
        aria-labelledby="appearance-options-heading"
        className="space-y-5"
      >
        <div>
          <h2
            id="appearance-options-heading"
            className="text-lg font-bold text-[var(--platform-text)]"
          >
            Elige un tema
          </h2>
          <p className="mt-1 text-sm text-[var(--platform-muted)]">
            Tu selección se guarda por cuenta en este dispositivo.
          </p>
        </div>

        <div
          role="radiogroup"
          aria-label="Tema de apariencia de la plataforma"
          className="grid gap-5 md:grid-cols-2 xl:grid-cols-3"
        >
          {appearanceOptions.map((option) => {
            const Icon = option.icon;
            const isSelected = appearanceTheme === option.theme;

            return (
              <button
                key={option.theme}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => chooseTheme(option.theme)}
                className={`appearance-option group rounded-3xl border p-5 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F05A28] ${
                  isSelected
                    ? "border-[#F05A28] bg-[#FFF5EF] shadow-lg shadow-[#F05A28]/10"
                    : "border-[var(--platform-border)] bg-[var(--platform-surface)] hover:border-[#F05A28]/50 hover:shadow-lg"
                }`}
              >
                <div className="mb-5 flex min-h-14 items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                        isSelected
                          ? "bg-[#F05A28] text-white"
                          : "bg-[var(--platform-page)] text-[var(--platform-muted)]"
                      }`}
                    >
                      <Icon size={20} aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-bold text-[var(--platform-text)]">
                        {option.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-[var(--platform-muted)]">
                        {option.description}
                      </p>
                    </div>
                  </div>
                  {isSelected && (
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F05A28] text-white">
                      <Check size={15} strokeWidth={3} aria-hidden="true" />
                    </span>
                  )}
                </div>

                <ThemePreview theme={option.theme} />

                <div className="mt-4 flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--platform-muted)]">
                    {option.previewLabel}
                  </span>
                  <span
                    className={`text-xs font-bold ${
                      isSelected ? "text-[#F05A28]" : "text-[var(--platform-muted)]"
                    }`}
                  >
                    {isSelected ? "Activo" : "Seleccionar"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <p
        aria-live="polite"
        className={`mt-6 text-sm ${
          saveError ? "text-red-600" : "text-[var(--platform-muted)]"
        }`}
      >
        {saveError
          ? "No se pudo guardar el cambio. Revisa el almacenamiento del navegador e inténtalo de nuevo."
          : "La preferencia se mantiene al cerrar sesión y volver a ingresar desde este dispositivo."}
      </p>
    </main>
  );
}
