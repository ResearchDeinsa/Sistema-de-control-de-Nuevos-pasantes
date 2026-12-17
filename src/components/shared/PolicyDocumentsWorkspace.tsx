"use client";

import React, { useState } from "react";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";

type PoliticaViewKey = "privacidad" | "incidentes" | "videos";

interface StaticVideoItem {
  id: string;
  title: string;
  subtitle: string;
  viewUrl: string;
  embedUrl: string;
}

const PRIVACY_DOC_VIEW_URL =
  "https://drive.google.com/file/d/1jXRvuqXEEOG3n45qSPGy0lzbP4TwvoW2/view?usp=drive_link";
const PRIVACY_DOC_EMBED_URL =
  "https://drive.google.com/file/d/1jXRvuqXEEOG3n45qSPGy0lzbP4TwvoW2/preview";

const INCIDENT_DOC_VIEW_URL =
  "https://drive.google.com/file/d/16D9jgnk0OTw7oMzuYJtpHZAm9ikqHn_w/view?usp=sharing";
const INCIDENT_DOC_EMBED_URL =
  "https://drive.google.com/file/d/16D9jgnk0OTw7oMzuYJtpHZAm9ikqHn_w/preview";

const OFFICIAL_VIDEOS: StaticVideoItem[] = [
  {
    id: "vid-1",
    title: "Video 1 · Políticas de Privacidad y Protección de Datos",
    subtitle: "Material audiovisual oficial de Deinsa Global",
    viewUrl:
      "https://drive.google.com/file/d/17Qd87NelZLmQtrzBiS2aqYUuIW2THwuC/view?usp=sharing",
    embedUrl:
      "https://drive.google.com/file/d/17Qd87NelZLmQtrzBiS2aqYUuIW2THwuC/preview",
  },
  {
    id: "vid-2",
    title: "Video 2 · Seguridad de la Información y Gestión de Incidentes",
    subtitle: "Material audiovisual oficial de Deinsa Global",
    viewUrl:
      "https://drive.google.com/file/d/1rbphdmxkH2Cu-uiZMEaLP45T8btkXGhy/view?usp=drive_link",
    embedUrl:
      "https://drive.google.com/file/d/1rbphdmxkH2Cu-uiZMEaLP45T8btkXGhy/preview",
  },
];

const INCIDENT_PLAN_SUMMARY = [
  "Alcance (SIG · ISO/IEC 27001:2022 e ISO 22301:2019): aplica a la infraestructura OCI, código fuente/repositorios (OCI y GitHub), bases de datos de clientes, endpoints en teletrabajo y proveedores críticos de DELPHOS SaaS.",
  "Categorías y Prioridades: Seguridad de la Información (SI-01 a SI-07) y Continuidad del Negocio (CN-01 a CN-05). Niveles de atención: Urgente (inmediata, máx. 30 min), Alta (máx. 1 h), Media (máx. 8 h hábiles) y Baja (máx. 2 días hábiles).",
  "Flujo obligatorio: reportar de inmediato en la Mesa de Ayuda de Delphos (canal alterno: correo, llamada o WhatsApp al RSI / Responsable de Continuidad), preservar evidencias, ejecutar contención/recuperación y documentar lecciones aprendidas.",
];

interface PolicyDocumentsWorkspaceProps {
  userEmail?: string;
  userName?: string;
  canManage?: boolean;
}

export function PolicyDocumentsWorkspace(
  props: PolicyDocumentsWorkspaceProps
) {
  void props;
  const [selectedView, setSelectedView] =
    useState<PoliticaViewKey>("privacidad");
  const [activeVideoId, setActiveVideoId] = useState<string>(
    OFFICIAL_VIDEOS[0].id
  );

  const currentVideo =
    OFFICIAL_VIDEOS.find((v) => v.id === activeVideoId) || OFFICIAL_VIDEOS[0];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="rounded-3xl border border-[#EAE5DB] bg-white p-6 shadow-2xs space-y-2">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
          <MaterialIcon name="policy" size={14} />
          GOBERNANZA Y SEGURIDAD · ACCESO PARA TODA LA PLATAFORMA
        </span>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#121316]">
          Privacidad, Políticas y Plan de Gestión de Incidentes
        </h1>
        <p className="text-sm text-[#6C707A] max-w-3xl">
          Consulta los documentos oficiales vigentes y los videos explicativos de Deinsa Global. Vista estática oficial de solo lectura para toda la plataforma.
        </p>
      </header>

      {/* 3 casillas: Políticas de Privacidad (PDF), Plan de Gestión de Incidentes (PDF) y Videos (2) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setSelectedView("privacidad")}
          className={`text-left rounded-3xl border p-5 transition-all cursor-pointer space-y-2.5 ${
            selectedView === "privacidad"
              ? "border-[#F05A28] bg-white shadow-md ring-2 ring-[#F05A28]/15"
              : "border-[#EAE5DB] bg-white hover:border-[#F05A28]/50"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[10px] font-extrabold text-blue-700">
              <MaterialIcon name="shield" size={12} />
              Políticas de Privacidad
            </span>
            <span className="rounded-full bg-[#121316] px-2.5 py-0.5 text-[10px] font-extrabold text-white">
              Versión 2.0
            </span>
          </div>
          <h2 className="text-base font-extrabold text-[#121316]">
            Políticas de Privacidad de la Plataforma
          </h2>
          <p className="text-xs text-[#6C707A] line-clamp-2">
            Lineamientos para el uso adecuado y la protección de los datos personales en Deinsa Global.
          </p>
          <div className="pt-1 text-[11px] font-bold text-[#F05A28]">
            {selectedView === "privacidad" ? "Viendo ahora" : "Ver documento →"}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSelectedView("incidentes")}
          className={`text-left rounded-3xl border p-5 transition-all cursor-pointer space-y-2.5 ${
            selectedView === "incidentes"
              ? "border-[#F05A28] bg-white shadow-md ring-2 ring-[#F05A28]/15"
              : "border-[#EAE5DB] bg-white hover:border-[#F05A28]/50"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800">
              <MaterialIcon name="health_and_safety" size={12} />
              Gestión de Incidentes
            </span>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700">
              Documento oficial
            </span>
          </div>
          <h2 className="text-base font-extrabold text-[#121316]">
            Plan de Gestión de Incidentes
          </h2>
          <p className="text-xs text-[#6C707A] line-clamp-2">
            Procedimientos para prevenir, detectar, reportar y atender incidentes de seguridad y continuidad Delphos SaaS.
          </p>
          <div className="pt-1 text-[11px] font-bold text-[#F05A28]">
            {selectedView === "incidentes" ? "Viendo ahora" : "Ver plan →"}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSelectedView("videos")}
          className={`text-left rounded-3xl border p-5 transition-all cursor-pointer space-y-2.5 ${
            selectedView === "videos"
              ? "border-[#F05A28] bg-white shadow-md ring-2 ring-[#F05A28]/15"
              : "border-[#EAE5DB] bg-white hover:border-[#F05A28]/50"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 border border-orange-200 px-2.5 py-0.5 text-[10px] font-extrabold text-[#F05A28]">
              <MaterialIcon name="play_circle" size={12} />
              Material Audiovisual
            </span>
            <span className="rounded-full bg-[#121316] px-2.5 py-0.5 text-[10px] font-extrabold text-white">
              2 videos
            </span>
          </div>
          <h2 className="text-base font-extrabold text-[#121316]">
            Videos Oficiales
          </h2>
          <p className="text-xs text-[#6C707A] line-clamp-2">
            Reproduce los 2 videos explicativos oficiales directamente en esta vista.
          </p>
          <div className="pt-1 text-[11px] font-bold text-[#F05A28]">
            {selectedView === "videos" ? "Viendo ahora" : "Ver videos →"}
          </div>
        </button>
      </div>

      {/* Sección 1: Políticas de Privacidad de la Plataforma (Versión 2.0) */}
      {selectedView === "privacidad" && (
        <section className="rounded-3xl border border-[#EAE5DB] bg-white p-6 shadow-2xs space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F1ECE2] pb-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#121316] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white">
                  Políticas de Privacidad
                </span>
                <span className="rounded-full bg-orange-100 px-3 py-1 text-[10px] font-extrabold text-[#F05A28]">
                  Versión 2.0
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-[#121316]">
                Políticas de Privacidad de la Plataforma
              </h2>
              <p className="text-sm text-[#4B5563] max-w-3xl leading-relaxed">
                Este documento establece los lineamientos para garantizar el uso adecuado y la protección de los datos personales que Deinsa Global y sus colaboradores recopilan, almacenan y utilizan en sus actividades.
              </p>
            </div>
            <a
              href={PRIVACY_DOC_VIEW_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2] px-3.5 py-2.5 text-xs font-bold text-[#121316] hover:border-[#F05A28]"
            >
              <MaterialIcon name="open_in_new" size={14} />
              <span>Abrir documento en Drive</span>
            </a>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2]">
            <iframe
              src={PRIVACY_DOC_EMBED_URL}
              title="Políticas de Privacidad de la Plataforma v2.0"
              className="h-[580px] w-full border-0"
              allow="autoplay"
            />
          </div>
        </section>
      )}

      {/* Sección 2: Plan de Gestión de Incidentes */}
      {selectedView === "incidentes" && (
        <section className="rounded-3xl border border-[#EAE5DB] bg-white p-6 shadow-2xs space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F1ECE2] pb-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#121316] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white">
                  SIG · ISO/IEC 27001:2022 &amp; ISO 22301:2019
                </span>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-[10px] font-extrabold text-emerald-700">
                  Documento oficial vigente
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-[#121316]">
                Plan de Gestión de Incidentes
              </h2>
              <p className="text-sm text-[#4B5563] max-w-3xl leading-relaxed">
                Este documento establece los procedimientos que Deinsa Global y sus colaboradores deben seguir para prevenir, detectar, reportar y atender incidentes que puedan afectar la seguridad de la información y la continuidad del servicio Delphos SaaS.
              </p>
            </div>
            <a
              href={INCIDENT_DOC_VIEW_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2] px-3.5 py-2.5 text-xs font-bold text-[#121316] hover:border-[#F05A28]"
            >
              <MaterialIcon name="open_in_new" size={14} />
              <span>Abrir documento en Drive</span>
            </a>
          </div>

          <div className="rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2]/70 p-5 space-y-2.5">
            <h3 className="text-sm sm:text-base font-extrabold text-[#121316]">
              Resumen ejecutivo del Plan de Gestión de Incidentes
            </h3>
            <ul className="space-y-2 text-xs sm:text-sm text-[#374151] leading-relaxed list-disc pl-5">
              {INCIDENT_PLAN_SUMMARY.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2]">
            <iframe
              src={INCIDENT_DOC_EMBED_URL}
              title="Plan de Gestión de Incidentes"
              className="h-[580px] w-full border-0"
              allow="autoplay"
            />
          </div>
        </section>
      )}

      {/* Sección 3: 2 Videos oficiales */}
      {selectedView === "videos" && (
        <section className="rounded-3xl border border-[#EAE5DB] bg-white p-6 shadow-2xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1ECE2] pb-4">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#F05A28]">
                MATERIAL AUDIOVISUAL OFICIAL · 2 VIDEOS
              </span>
              <h2 className="mt-0.5 text-xl font-black text-[#121316]">
                Videos de Políticas, Privacidad y Gestión de Incidentes
              </h2>
            </div>
            <a
              href={currentVideo.viewUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] px-3.5 py-2 text-xs font-bold text-[#121316] hover:border-[#F05A28]"
            >
              <MaterialIcon name="open_in_new" size={14} />
              <span>Abrir video actual en Drive</span>
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {OFFICIAL_VIDEOS.map((vid, idx) => {
              const isSelected = vid.id === currentVideo.id;
              return (
                <button
                  key={vid.id}
                  type="button"
                  onClick={() => setActiveVideoId(vid.id)}
                  className={`text-left rounded-2xl border p-4 transition-all cursor-pointer space-y-1.5 ${
                    isSelected
                      ? "border-[#F05A28] bg-[#121316] text-white shadow-sm"
                      : "border-[#EAE5DB] bg-[#FAF7F2] text-[#121316] hover:border-[#F05A28]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        isSelected
                          ? "bg-[#F05A28] text-white"
                          : "bg-white text-[#F05A28] border border-[#EAE5DB]"
                      }`}
                    >
                      Video {idx + 1}
                    </span>
                    <MaterialIcon
                      name={isSelected ? "play_circle" : "smart_display"}
                      size={18}
                      className={isSelected ? "text-[#F05A28]" : "text-neutral-500"}
                    />
                  </div>
                  <p className="text-xs font-extrabold leading-snug">
                    {vid.title}
                  </p>
                  <p
                    className={`text-[10px] ${
                      isSelected ? "text-neutral-300" : "text-[#6C707A]"
                    }`}
                  >
                    {vid.subtitle}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#EAE5DB] bg-black">
            <iframe
              key={currentVideo.id}
              src={currentVideo.embedUrl}
              title={currentVideo.title}
              className="h-[460px] w-full border-0"
              allow="autoplay; fullscreen"
              allowFullScreen
            />
          </div>
        </section>
      )}
    </div>
  );
}
