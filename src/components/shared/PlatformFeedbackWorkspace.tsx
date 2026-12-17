"use client";

import React, { useEffect, useState } from "react";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import { AdminStateService } from "@/src/services/adminStateService";
import type {
  PlatformFeedbackItem,
  PlatformFeedbackKind,
  UserRole,
} from "@/src/services/adminTypes";

interface PlatformFeedbackWorkspaceProps {
  userEmail: string;
  userName: string;
  userRole: UserRole;
  department: string;
}

const AFFECTED_AREA_OPTIONS = [
  "Inicio / Módulos",
  "TableroLab / Proyectos",
  "Asistencia",
  "Agenda",
  "Control (C&H)",
  "Ruleta de Control",
  "Historial",
  "Notificación (Licitaciones)",
  "Ausencias y buzón",
  "Privacidad y políticas",
  "Delphos",
  "Chat en vivo",
  "Otra pantalla / General",
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function PlatformFeedbackWorkspace({
  userEmail,
  userName,
  userRole,
  department,
}: PlatformFeedbackWorkspaceProps) {
  const [kind, setKind] = useState<PlatformFeedbackKind>("error_bug");
  const [fullName, setFullName] = useState(userName || "");
  const [affectedArea, setAffectedArea] = useState(AFFECTED_AREA_OPTIONS[0]);
  const [requestedSectionName, setRequestedSectionName] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [attachmentName, setAttachmentName] = useState("");
  const [attachmentType, setAttachmentType] = useState("");
  const [attachmentSizeLabel, setAttachmentSizeLabel] = useState("");
  const [attachmentDataUrl, setAttachmentDataUrl] = useState("");
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const [mySubmissions, setMySubmissions] = useState<PlatformFeedbackItem[]>([]);

  useEffect(() => {
    const sync = () => {
      const mine = AdminStateService.getPlatformFeedbacks().filter(
        (f) => f.authorEmail.toLowerCase() === userEmail.toLowerCase()
      );
      setMySubmissions(mine);
    };
    const t = window.setTimeout(sync, 0);
    const unsub = AdminStateService.subscribeLiveState(sync, 2000);
    return () => {
      window.clearTimeout(t);
      unsub();
    };
  }, [userEmail]);

  function showToast(type: "ok" | "err", text: string) {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 4000);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      showToast(
        "err",
        "El archivo supera 4 MB. Sube una captura o documento más liviano."
      );
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setAttachmentName(file.name);
      setAttachmentType(file.type || "application/octet-stream");
      setAttachmentSizeLabel(formatFileSize(file.size));
      setAttachmentDataUrl(
        typeof reader.result === "string" ? reader.result : ""
      );
    };
    reader.readAsDataURL(file);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanDesc = description.trim();
    const cleanTitle = title.trim();
    if (!cleanDesc || !cleanTitle) {
      showToast(
        "err",
        "Completa el título breve y la descripción para enviar tu feedback."
      );
      return;
    }
    if (kind === "nueva_seccion" && !requestedSectionName.trim()) {
      showToast(
        "err",
        "Indica el nombre o idea de la nueva sección que deseas proponer."
      );
      return;
    }

    const item: PlatformFeedbackItem = {
      id: `pfb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind,
      authorName: fullName.trim() || userName || userEmail,
      authorEmail: userEmail,
      authorRole: userRole,
      department: department || "Sin asignar",
      affectedArea,
      requestedSectionName:
        kind === "nueva_seccion" ? requestedSectionName.trim() : undefined,
      title: cleanTitle,
      description: cleanDesc,
      attachmentName: attachmentName || undefined,
      attachmentType: attachmentType || undefined,
      attachmentSizeLabel: attachmentSizeLabel || undefined,
      attachmentDataUrl: attachmentDataUrl || undefined,
      status: "nuevo",
      alertPendingApproval: true,
      createdAt: Date.now(),
    };

    AdminStateService.submitPlatformFeedback(item);
    setTitle("");
    setDescription("");
    setRequestedSectionName("");
    setAttachmentName("");
    setAttachmentType("");
    setAttachmentSizeLabel("");
    setAttachmentDataUrl("");
    showToast(
      "ok",
      "¡Gracias! Tu feedback fue enviado al equipo de R&D para mejorar la plataforma."
    );
  }

  const kindLabel: Record<PlatformFeedbackKind, string> = {
    error_bug: "Error / Bug",
    mejora_plataforma: "Mejora de plataforma",
    nueva_seccion: "Nueva sección",
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-2xl border px-4 py-3 text-xs font-bold shadow-2xl backdrop-blur-md ${
            toast.type === "ok"
              ? "border-emerald-500/40 bg-[#131418]/95 text-white"
              : "border-red-400 bg-red-50 text-red-800"
          }`}
        >
          <MaterialIcon
            name={toast.type === "ok" ? "check_circle" : "error"}
            size={18}
            className={
              toast.type === "ok" ? "text-emerald-400" : "text-red-600"
            }
          />
          <span>{toast.text}</span>
        </div>
      )}

      <header className="rounded-3xl border border-[#EAE5DB] bg-white p-6 shadow-2xs space-y-1.5">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
          <MaterialIcon name="campaign" size={14} />
          MEJORA CONTINUA · ACCESO PARA TODA LA PLATAFORMA
        </span>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#121316]">
          Feedback de la Plataforma
        </h1>
        <p className="text-sm text-[#6C707A] max-w-3xl">
          ¿Encontraste un error, bug, quieres mejorar algo o necesitas una nueva sección? Cuéntanos aquí y adjunta tu captura de pantalla o archivo; el equipo de R&amp;D lo recibe en tiempo real.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Guía visual con imagen "¡Queremos mejorar la plataforma!" */}
        <aside className="lg:col-span-5 rounded-3xl border border-[#EAE5DB] bg-white p-5 shadow-2xs space-y-4">
          <div className="overflow-hidden rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/feedback-improve.jpg"
              alt="Queremos mejorar la plataforma"
              className="w-full h-auto object-cover"
            />
          </div>
          <div className="space-y-2">
            <h2 className="text-base font-black text-[#121316]">
              ¡Queremos mejorar la plataforma contigo!
            </h2>
            <p className="text-xs text-[#6C707A] leading-relaxed">
              Tu opinión llega directo al equipo de Ingeniería - R&amp;D. Puedes reportar errores con captura, sugerir ajustes visuales o pedir nuevas secciones para tu área.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 pt-1 text-center">
            <div className="rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] p-2.5">
              <MaterialIcon
                name="bug_report"
                size={18}
                className="mx-auto text-[#F05A28]"
              />
              <p className="mt-1 text-[10px] font-extrabold text-[#121316]">
                Bugs / Errores
              </p>
            </div>
            <div className="rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] p-2.5">
              <MaterialIcon
                name="auto_fix_high"
                size={18}
                className="mx-auto text-[#F05A28]"
              />
              <p className="mt-1 text-[10px] font-extrabold text-[#121316]">
                Mejoras UI
              </p>
            </div>
            <div className="rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] p-2.5">
              <MaterialIcon
                name="add_box"
                size={18}
                className="mx-auto text-[#F05A28]"
              />
              <p className="mt-1 text-[10px] font-extrabold text-[#121316]">
                Nueva sección
              </p>
            </div>
          </div>
        </aside>

        {/* Formulario principal */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-3xl border border-[#EAE5DB] bg-white p-6 shadow-2xs space-y-4"
        >
          <div className="border-b border-[#F1ECE2] pb-3">
            <h2 className="text-base sm:text-lg font-extrabold text-[#121316]">
              Enviar reporte o sugerencia
            </h2>
            <p className="text-xs text-[#6C707A]">
              Adjunta capturas, PDFs o cualquier archivo para ayudarnos a resolverlo rápido.
            </p>
          </div>

          {/* Selector de tipo */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-neutral-500">
              ¿Qué deseas reportar?
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(
                [
                  {
                    key: "error_bug",
                    label: "Error / Bug",
                    icon: "bug_report",
                  },
                  {
                    key: "mejora_plataforma",
                    label: "Mejorar plataforma",
                    icon: "auto_fix_high",
                  },
                  {
                    key: "nueva_seccion",
                    label: "Nueva sección",
                    icon: "add_circle",
                  },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setKind(opt.key)}
                  className={`flex items-center justify-center gap-1.5 rounded-2xl border px-3 py-2.5 text-xs font-extrabold transition-all cursor-pointer ${
                    kind === opt.key
                      ? "border-[#F05A28] bg-[#121316] text-white shadow-sm"
                      : "border-[#EAE5DB] bg-[#FAF7F2] text-[#121316] hover:border-[#F05A28]"
                  }`}
                >
                  <MaterialIcon name={opt.icon} size={15} />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-neutral-500 mb-1">
                Tu nombre
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-2 text-xs font-semibold text-[#121316] focus:border-[#F05A28] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-neutral-500 mb-1">
                Sección relacionada
              </label>
              <select
                value={affectedArea}
                onChange={(e) => setAffectedArea(e.target.value)}
                className="w-full rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-2 text-xs font-semibold text-[#121316] focus:border-[#F05A28] focus:bg-white focus:outline-none"
              >
                {AFFECTED_AREA_OPTIONS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {kind === "nueva_seccion" && (
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#F05A28] mb-1">
                Nombre o idea de la nueva sección *
              </label>
              <input
                type="text"
                value={requestedSectionName}
                onChange={(e) => setRequestedSectionName(e.target.value)}
                placeholder="Ej. Panel de métricas por proyecto o Calendario de entregas"
                required
                className="w-full rounded-xl border border-[#F05A28]/50 bg-orange-50/40 px-3 py-2 text-xs font-semibold text-[#121316] focus:border-[#F05A28] focus:bg-white focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-neutral-500 mb-1">
              Título breve *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. No carga la captura en Asistencia / Propongo agregar filtro"
              required
              className="w-full rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-2 text-xs font-semibold text-[#121316] focus:border-[#F05A28] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-neutral-500 mb-1">
              Descripción del error, bug o mejora *
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explica qué ocurrió, qué esperabas ver o qué funcionalidad te gustaría agregar..."
              required
              className="w-full rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-2.5 text-xs text-[#121316] focus:border-[#F05A28] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Subir imagen o archivo de cualquier tipo */}
          <div className="rounded-2xl border border-dashed border-[#D6CFC3] bg-[#FAF7F2]/70 p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold text-[#121316]">
                  Adjuntar captura de pantalla o archivo (cualquier tipo)
                </p>
                <p className="text-[11px] text-[#6C707A]">
                  Opcional · Imágenes, PDF, Word, Excel, logs o video corto (máx. 4 MB).
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAE5DB] bg-white px-3 py-1.5 text-xs font-bold text-[#121316] hover:border-[#F05A28] cursor-pointer">
                <MaterialIcon name="attach_file" size={15} />
                <span>Subir archivo</span>
                <input
                  type="file"
                  accept="*/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>

            {attachmentName && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#EAE5DB] bg-white px-3 py-2 text-xs">
                <span className="font-bold text-[#121316] truncate">
                  {attachmentName} ({attachmentSizeLabel})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setAttachmentName("");
                    setAttachmentType("");
                    setAttachmentSizeLabel("");
                    setAttachmentDataUrl("");
                  }}
                  className="text-[11px] font-bold text-red-600 cursor-pointer"
                >
                  Quitar
                </button>
              </div>
            )}
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#F05A28] py-3 text-sm font-black text-white shadow-md hover:bg-[#d94d1e] transition-colors cursor-pointer"
          >
            <MaterialIcon name="send" size={16} />
            <span>Enviar feedback a R&amp;D</span>
          </button>
        </form>
      </div>

      {/* Historial personal de envíos (solo los del usuario actual) */}
      {mySubmissions.length > 0 && (
        <section className="rounded-3xl border border-[#EAE5DB] bg-white p-5 sm:p-6 shadow-2xs space-y-3">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#6C707A]">
            Mis reportes enviados ({mySubmissions.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {mySubmissions.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2]/70 p-4 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[#121316] px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                    {kindLabel[m.kind]}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                      m.status === "resuelto"
                        ? "bg-emerald-100 text-emerald-700"
                        : m.status === "revisado"
                        ? "bg-blue-100 text-blue-700"
                        : "bg-orange-100 text-[#F05A28]"
                    }`}
                  >
                    {m.status === "resuelto"
                      ? "Resuelto"
                      : m.status === "revisado"
                      ? "En revisión"
                      : "Enviado"}
                  </span>
                </div>
                <p className="font-extrabold text-[#121316]">{m.title}</p>
                <p className="text-[#4B5563] line-clamp-2">{m.description}</p>
                {m.attachmentName && (
                  <p className="text-[10px] font-semibold text-[#F05A28]">
                    Adjunto: {m.attachmentName}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
