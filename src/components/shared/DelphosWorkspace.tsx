"use client";

import React, { useEffect, useState } from "react";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";

interface DelphosResource {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  icon: string;
  url: string;
  embedUrl?: string;
  accentClass: string;
}

const DELPHOS_WEB_URL = "https://delphos-app-rho.vercel.app/login";

const DELPHOS_RESOURCES: DelphosResource[] = [
  {
    id: "resumen-genially",
    title: "Resumen ejecutivo Delphos",
    subtitle:
      "Presentación ejecutiva interactiva en Genially con la visión general del ecosistema Delphos.",
    badge: "Genially Interactivo",
    icon: "auto_awesome_motion",
    url: "https://view.genially.com/67d85a54f08f2c0996b97e5a",
    embedUrl: "https://view.genially.com/67d85a54f08f2c0996b97e5a",
    accentClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  {
    id: "guia-evaluacion",
    title: "Guía de evaluación presentación Delphos",
    subtitle:
      "Documento de criterios y lineamientos oficiales para evaluar la presentación de Delphos.",
    badge: "Google Docs",
    icon: "fact_check",
    url: "https://docs.google.com/document/d/1FDD3uv5yHq2DTVgABs8QVh-1vGbMS_-PUMnGE4iP4vQ/edit?tab=t.0#heading=h.j50f43tpuo7a",
    embedUrl:
      "https://docs.google.com/document/d/1FDD3uv5yHq2DTVgABs8QVh-1vGbMS_-PUMnGE4iP4vQ/preview",
    accentClass: "bg-blue-50 text-blue-700 border-blue-200",
  },
  {
    id: "guia-introduccion",
    title: "Guía de introducción pasantes Delphos",
    subtitle:
      "Manual paso a paso para nuevos pasantes sobre el funcionamiento e integración en Delphos.",
    badge: "Google Drive · Guía PDF",
    icon: "menu_book",
    url: "https://drive.google.com/file/d/11e0aOV8rPnHHu4LiK8-uhPWbD4wl4MzE/view",
    embedUrl:
      "https://drive.google.com/file/d/11e0aOV8rPnHHu4LiK8-uhPWbD4wl4MzE/preview",
    accentClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    id: "videos-pasante",
    title: "Videos para ingresar a la página Delphos",
    subtitle:
      "Carpeta de videos explicativos para pasantes (Apartado público) con el recorrido de ingreso.",
    badge: "Pasante · Apartado público",
    icon: "play_circle",
    url: "https://drive.google.com/drive/folders/1dNdm0TiflnRXtOK97GZzvaKWbCBc5Zxv",
    accentClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
];

const SLIDE_IMAGES = [
  "/delphos-slides/slide-1.png",
  "/delphos-slides/slide-2.png",
  "/delphos-slides/slide-3.png",
  "/delphos-slides/slide-4.png",
  "/delphos-slides/slide-5.png",
  "/delphos-slides/slide-6.png",
  "/delphos-slides/slide-7.png",
];

type DelphosTab = "todo" | "frontend" | "recursos" | "diapositivas";
type SlideViewMode = "carousel" | "scroll";

export function DelphosWorkspace() {
  const [activeTab, setActiveTab] = useState<DelphosTab>("todo");
  const [slideIndex, setSlideIndex] = useState(0);
  const [slideMode, setSlideMode] = useState<SlideViewMode>("carousel");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [previewResource, setPreviewResource] =
    useState<DelphosResource | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (slideMode !== "carousel") return;
      if (e.key === "ArrowRight") {
        setSlideIndex((prev) => (prev + 1) % SLIDE_IMAGES.length);
      } else if (e.key === "ArrowLeft") {
        setSlideIndex(
          (prev) => (prev - 1 + SLIDE_IMAGES.length) % SLIDE_IMAGES.length
        );
      } else if (e.key === "Escape" && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [slideMode, isFullscreen]);

  const showFrontend = activeTab === "todo" || activeTab === "frontend";
  const showRecursos = activeTab === "todo" || activeTab === "recursos";
  const showSlides = activeTab === "todo" || activeTab === "diapositivas";

  return (
    <div className="space-y-7">
      {/* Encabezado */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
            ECOSISTEMA DELPHOS · RECURSOS PARA PASANTES
          </p>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#121316]">
            Delphos · Plataforma, Guías y Presentación Oficial
          </h1>
          <p className="max-w-2xl text-xs sm:text-sm text-[#6C707A]">
            Accede al frontend web de Delphos, consulta las guías oficiales y
            recorre directamente desde aquí las diapositivas de la Presentación
            Oficial Deinsa 2026.
          </p>
        </div>

        {/* Pestañas de vista */}
        <div className="inline-flex flex-wrap items-center gap-1 rounded-2xl border border-[#EAE5DB] bg-white p-1 shadow-2xs">
          {(
            [
              { id: "todo", label: "Vista completa" },
              { id: "frontend", label: "Frontend Web" },
              { id: "recursos", label: "Guías y Videos" },
              { id: "diapositivas", label: "Presentación 2026 (7)" },
            ] as { id: DelphosTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                activeTab === t.id
                  ? "bg-[#121316] text-white"
                  : "text-[#4B5563] hover:bg-[#FAF7F2]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. Card Interactiva del Frontend Delphos */}
      {showFrontend && (
        <a
          href={DELPHOS_WEB_URL}
          target="_blank"
          rel="noreferrer"
          className="group block overflow-hidden rounded-3xl border border-[#EAE5DB] bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#F05A28] hover:shadow-lg"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Vista previa visual del Frontend */}
            <div className="relative bg-[#FAF7F2] p-4 sm:p-6 lg:col-span-7 flex items-center justify-center border-b lg:border-b-0 lg:border-r border-[#EAE5DB]">
              <div className="w-full overflow-hidden rounded-2xl border border-[#EAE5DB] bg-white shadow-md">
                <div className="flex items-center justify-between border-b border-[#EAE5DB] bg-[#131418] px-3.5 py-2 text-[11px] text-neutral-300">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  </div>
                  <span className="truncate font-mono text-[10px] text-neutral-300">
                    https://delphos-app-rho.vercel.app/login
                  </span>
                  <MaterialIcon
                    name="open_in_new"
                    size={13}
                    className="text-[#F05A28]"
                  />
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/delphos-login-preview.png"
                  alt="Vista previa del Frontend Web Delphos Onboarding"
                  className="w-full h-auto object-cover transition-transform duration-300 group-hover:scale-[1.015]"
                />
              </div>
            </div>

            {/* Descripción y CTA de redirección */}
            <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-5 space-y-5">
              <div className="space-y-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF5F1] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#F05A28]">
                  <MaterialIcon name="language" size={14} />
                  Delphos WEB · Acceso Directo
                </span>

                <h2 className="text-xl sm:text-2xl font-black text-[#121316] group-hover:text-[#F05A28] transition-colors">
                  Frontend Delphos Onboarding
                </h2>

                <p className="text-xs sm:text-sm leading-relaxed text-[#6C707A]">
                  Haz clic en esta tarjeta para abrir e ingresar directamente a
                  la aplicación web oficial de <strong>Delphos Onboarding</strong>{" "}
                  con tu correo institucional.
                </p>

                <div className="rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2] px-3.5 py-2.5 text-xs font-mono text-[#4B5563] break-all">
                  {DELPHOS_WEB_URL}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-xs font-bold text-[#6C707A]">
                  Abre en nueva pestaña
                </span>
                <span className="inline-flex items-center gap-2 rounded-2xl bg-[#F05A28] px-5 py-2.5 text-xs font-extrabold text-white shadow-md shadow-[#F05A28]/25 group-hover:bg-[#E04D1B] transition-colors">
                  <span>Abrir Delphos Web</span>
                  <MaterialIcon name="arrow_forward" size={16} />
                </span>
              </div>
            </div>
          </div>
        </a>
      )}

      {/* 2. Vistas / Cards del documento PDF de enlaces */}
      {showRecursos && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#F05A28]">
                DOCUMENTACIÓN Y MATERIAL DE APOYO
              </p>
              <h2 className="text-lg sm:text-xl font-black text-[#121316]">
                Guías, Resumen Ejecutivo y Videos de Ingreso
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {DELPHOS_RESOURCES.map((res) => (
              <div
                key={res.id}
                className="flex flex-col justify-between rounded-3xl border border-[#EAE5DB] bg-white p-5 sm:p-6 shadow-2xs transition-all hover:border-[#F05A28]/60 hover:shadow-md space-y-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold ${res.accentClass}`}
                    >
                      <MaterialIcon name={res.icon} size={14} />
                      {res.badge}
                    </span>
                  </div>

                  <h3 className="text-base sm:text-lg font-extrabold text-[#121316]">
                    {res.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-[#6C707A]">
                    {res.subtitle}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EAE5DB] pt-3">
                  {res.embedUrl ? (
                    <button
                      type="button"
                      onClick={() => setPreviewResource(res)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] px-3.5 py-2 text-xs font-bold text-[#121316] hover:border-[#F05A28] hover:text-[#F05A28] transition-colors cursor-pointer"
                    >
                      <MaterialIcon name="visibility" size={15} />
                      <span>Ver dentro de plataforma</span>
                    </button>
                  ) : (
                    <span className="text-[11px] font-semibold text-[#6C707A]">
                      Carpeta pública de videos
                    </span>
                  )}

                  <a
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#121316] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#F05A28] transition-colors"
                  >
                    <span>Abrir recurso</span>
                    <MaterialIcon name="open_in_new" size={14} />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3. Visor integrado directamente en plataforma: Presentación Oficial Deinsa 2026 */}
      {showSlides && (
        <section className="rounded-3xl border border-[#EAE5DB] bg-white p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#F05A28]">
                DIAPOSITIVAS INTEGRADAS EN PLATAFORMA
              </p>
              <h2 className="text-lg sm:text-xl font-black text-[#121316]">
                Presentación Oficial Deinsa 2026
              </h2>
              <p className="text-xs text-[#6C707A]">
                Desplaza libremente por las {SLIDE_IMAGES.length} diapositivas
                directamente aquí sin descargar archivos pesados.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] p-1">
                <button
                  type="button"
                  onClick={() => setSlideMode("carousel")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                    slideMode === "carousel"
                      ? "bg-[#121316] text-white"
                      : "text-[#4B5563]"
                  }`}
                >
                  Diapositiva a diapositiva
                </button>
                <button
                  type="button"
                  onClick={() => setSlideMode("scroll")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                    slideMode === "scroll"
                      ? "bg-[#121316] text-white"
                      : "text-[#4B5563]"
                  }`}
                >
                  Desplazar todas ({SLIDE_IMAGES.length})
                </button>
              </div>

              {slideMode === "carousel" && (
                <button
                  type="button"
                  onClick={() => setIsFullscreen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-2 text-xs font-bold text-[#121316] hover:border-[#F05A28] cursor-pointer"
                >
                  <MaterialIcon name="fullscreen" size={16} />
                  <span>Pantalla completa</span>
                </button>
              )}
            </div>
          </div>

          {slideMode === "carousel" ? (
            <div className="space-y-4">
              {/* Visor principal 16:9 */}
              <div className="relative overflow-hidden rounded-2xl border border-[#EAE5DB] bg-[#131418]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={SLIDE_IMAGES[slideIndex]}
                  alt={`Presentación Oficial Deinsa 2026 - Diapositiva ${
                    slideIndex + 1
                  }`}
                  className="mx-auto w-full max-h-[640px] object-contain bg-white"
                />

                <button
                  type="button"
                  onClick={() =>
                    setSlideIndex(
                      (prev) =>
                        (prev - 1 + SLIDE_IMAGES.length) % SLIDE_IMAGES.length
                    )
                  }
                  aria-label="Diapositiva anterior"
                  className="absolute left-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-black/65 text-white hover:bg-[#F05A28] transition-colors cursor-pointer shadow-lg"
                >
                  <MaterialIcon name="chevron_left" size={24} />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setSlideIndex((prev) => (prev + 1) % SLIDE_IMAGES.length)
                  }
                  aria-label="Siguiente diapositiva"
                  className="absolute right-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-black/65 text-white hover:bg-[#F05A28] transition-colors cursor-pointer shadow-lg"
                >
                  <MaterialIcon name="chevron_right" size={24} />
                </button>

                <div className="absolute bottom-3 right-3 rounded-full bg-black/75 px-3 py-1 text-xs font-bold text-white">
                  Diapositiva {slideIndex + 1} / {SLIDE_IMAGES.length}
                </div>
              </div>

              {/* Tira desplazable de miniaturas */}
              <div className="flex gap-3 overflow-x-auto pb-2">
                {SLIDE_IMAGES.map((src, idx) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setSlideIndex(idx)}
                    className={`group relative shrink-0 w-36 overflow-hidden rounded-xl border-2 transition-all cursor-pointer ${
                      slideIndex === idx
                        ? "border-[#F05A28] shadow-md"
                        : "border-[#EAE5DB] opacity-75 hover:opacity-100"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt={`Miniatura diapositiva ${idx + 1}`}
                      className="h-20 w-full object-cover"
                    />
                    <span
                      className={`absolute bottom-1 right-1 rounded-md px-1.5 py-0.5 text-[10px] font-black ${
                        slideIndex === idx
                          ? "bg-[#F05A28] text-white"
                          : "bg-black/70 text-white"
                      }`}
                    >
                      {idx + 1}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Modo desplazamiento continuo vertical */
            <div className="max-h-[75vh] space-y-5 overflow-y-auto rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2] p-4">
              {SLIDE_IMAGES.map((src, idx) => (
                <div
                  key={src}
                  className="overflow-hidden rounded-2xl border border-[#EAE5DB] bg-white shadow-xs"
                >
                  <div className="flex items-center justify-between border-b border-[#EAE5DB] px-4 py-2 text-xs font-bold text-[#6C707A]">
                    <span>Presentación Oficial Deinsa 2026</span>
                    <span className="rounded-full bg-[#FAF7F2] px-2.5 py-0.5 text-[11px] font-black text-[#121316]">
                      Diapositiva {idx + 1} de {SLIDE_IMAGES.length}
                    </span>
                  </div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt={`Diapositiva ${idx + 1}`}
                    className="w-full h-auto object-contain"
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Modal de pantalla completa para las diapositivas */}
      {isFullscreen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/95 p-4 text-white">
          <div className="flex items-center justify-between pb-3">
            <span className="text-sm font-extrabold">
              Presentación Oficial Deinsa 2026 · Diapositiva {slideIndex + 1} /{" "}
              {SLIDE_IMAGES.length}
            </span>
            <button
              type="button"
              onClick={() => setIsFullscreen(false)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#F05A28] cursor-pointer"
            >
              <MaterialIcon name="close" size={16} />
              <span>Cerrar</span>
            </button>
          </div>
          <div className="relative flex flex-1 items-center justify-center overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={SLIDE_IMAGES[slideIndex]}
              alt={`Diapositiva ${slideIndex + 1}`}
              className="max-h-full max-w-full rounded-xl object-contain"
            />
            <button
              type="button"
              onClick={() =>
                setSlideIndex(
                  (prev) =>
                    (prev - 1 + SLIDE_IMAGES.length) % SLIDE_IMAGES.length
                )
              }
              className="absolute left-4 top-1/2 -translate-y-1/2 flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white hover:bg-[#F05A28] cursor-pointer"
              aria-label="Diapositiva anterior"
            >
              <MaterialIcon name="chevron_left" size={28} />
            </button>
            <button
              type="button"
              onClick={() =>
                setSlideIndex((prev) => (prev + 1) % SLIDE_IMAGES.length)
              }
              className="absolute right-4 top-1/2 -translate-y-1/2 flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white hover:bg-[#F05A28] cursor-pointer"
              aria-label="Siguiente diapositiva"
            >
              <MaterialIcon name="chevron_right" size={28} />
            </button>
          </div>
        </div>
      )}

      {/* Modal vista previa integrada de Genially / Docs / Drive */}
      {previewResource && previewResource.embedUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[#EAE5DB] bg-white shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAE5DB] px-5 py-3.5">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#F05A28]">
                  {previewResource.badge}
                </p>
                <h3 className="text-sm sm:text-base font-black text-[#121316]">
                  {previewResource.title}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={previewResource.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-xl bg-[#F05A28] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#E04D1B]"
                >
                  <span>Abrir en nueva pestaña</span>
                  <MaterialIcon name="open_in_new" size={14} />
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewResource(null)}
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] text-[#121316] hover:bg-[#EFE9DF] cursor-pointer"
                  aria-label="Cerrar vista previa"
                >
                  <MaterialIcon name="close" size={18} />
                </button>
              </div>
            </div>
            <iframe
              src={previewResource.embedUrl}
              title={previewResource.title}
              className="h-full w-full flex-1 border-0 bg-[#FAF7F2]"
              allowFullScreen
            />
          </div>
        </div>
      )}
    </div>
  );
}
