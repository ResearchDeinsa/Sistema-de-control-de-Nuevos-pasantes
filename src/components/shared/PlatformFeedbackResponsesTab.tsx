"use client";

import React, { useEffect, useMemo, useState } from "react";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import { COSTA_RICA_TIMEZONE } from "@/src/lib/time/costaRicaTime";
import { AdminStateService } from "@/src/services/adminStateService";
import type {
  PlatformFeedbackItem,
  PlatformFeedbackKind,
  PlatformFeedbackStatus,
} from "@/src/services/adminTypes";

function formatDateCR(ts: number): string {
  try {
    return new Intl.DateTimeFormat("es-CR", {
      timeZone: COSTA_RICA_TIMEZONE,
      day: "2-digit",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(ts));
  } catch {
    return "—";
  }
}

export function PlatformFeedbackResponsesTab({
  reviewerName,
}: {
  reviewerName: string;
}) {
  const [items, setItems] = useState<PlatformFeedbackItem[]>([]);
  const [filterKind, setFilterKind] = useState<string>("todos");
  const [filterStatus, setFilterStatus] = useState<string>("todos");

  useEffect(() => {
    const sync = () => {
      setItems(AdminStateService.getPlatformFeedbacks());
    };
    const t = window.setTimeout(sync, 0);
    const unsub = AdminStateService.subscribeLiveState(sync, 1800);
    return () => {
      window.clearTimeout(t);
      unsub();
    };
  }, []);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (filterKind !== "todos" && item.kind !== filterKind) return false;
      if (filterStatus !== "todos" && item.status !== filterStatus) return false;
      return true;
    });
  }, [items, filterKind, filterStatus]);

  const kindMeta: Record<
    PlatformFeedbackKind,
    { label: string; badge: string }
  > = {
    error_bug: {
      label: "Error / Bug",
      badge: "bg-red-100 text-red-700 border border-red-200",
    },
    mejora_plataforma: {
      label: "Mejora plataforma",
      badge: "bg-blue-100 text-blue-700 border border-blue-200",
    },
    nueva_seccion: {
      label: "Nueva sección",
      badge: "bg-purple-100 text-purple-800 border border-purple-200",
    },
  };

  function setStatus(id: string, status: PlatformFeedbackStatus) {
    AdminStateService.updatePlatformFeedbackStatus(id, status, reviewerName);
    setItems(AdminStateService.getPlatformFeedbacks());
  }

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-[#EAE5DB] bg-white p-5 sm:p-6 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#F05A28]">
            EXCLUSIVO R&amp;D · BUZÓN TÉCNICO EN TIEMPO REAL
          </span>
          <h2 className="text-lg sm:text-xl font-black text-[#121316]">
            Respuestas de Feedback de la Plataforma ({items.length})
          </h2>
          <p className="text-xs text-[#6C707A]">
            Aquí llegan en tiempo real todos los reportes de errores, bugs, capturas y solicitudes de nuevas secciones enviados por pasantes y líderes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterKind}
            onChange={(e) => setFilterKind(e.target.value)}
            aria-label="Filtrar por tipo"
            className="rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-1.5 text-xs font-bold text-[#121316]"
          >
            <option value="todos">Todos los tipos</option>
            <option value="error_bug">Error / Bug</option>
            <option value="mejora_plataforma">Mejora plataforma</option>
            <option value="nueva_seccion">Nueva sección</option>
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            aria-label="Filtrar por estado"
            className="rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-1.5 text-xs font-bold text-[#121316]"
          >
            <option value="todos">Todos los estados</option>
            <option value="nuevo">Nuevos</option>
            <option value="revisado">En revisión</option>
            <option value="resuelto">Resueltos</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#E5DFD5] bg-white p-10 text-center space-y-2">
          <MaterialIcon
            name="inbox"
            size={34}
            className="mx-auto text-neutral-400"
          />
          <p className="text-sm font-bold text-[#121316]">
            No hay reportes en Feedback que coincidan con este filtro
          </p>
          <p className="text-xs text-[#6C707A]">
            Cuando alguien envíe un error, mejora o propuesta de nueva sección desde &quot;Feedback plataforma&quot;, aparecerá aquí al instante.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const km = kindMeta[item.kind];
            const isImage = Boolean(
              item.attachmentDataUrl &&
                (item.attachmentType?.startsWith("image/") ||
                  item.attachmentDataUrl.startsWith("data:image/"))
            );

            return (
              <div
                key={item.id}
                className="rounded-3xl border border-[#EAE5DB] bg-white p-5 sm:p-6 shadow-2xs space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F1ECE2] pb-3.5">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${km.badge}`}
                      >
                        {km.label}
                      </span>
                      <span className="rounded-full border border-[#EAE5DB] bg-[#FAF7F2] px-2.5 py-0.5 text-[10px] font-bold text-[#121316]">
                        {item.affectedArea}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                          item.status === "resuelto"
                            ? "bg-emerald-100 text-emerald-700"
                            : item.status === "revisado"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-orange-100 text-[#F05A28]"
                        }`}
                      >
                        {item.status === "resuelto"
                          ? "Resuelto"
                          : item.status === "revisado"
                          ? "En revisión"
                          : "Nuevo"}
                      </span>
                    </div>
                    <h3 className="text-base font-black text-[#121316]">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#6C707A]">
                      Enviado por <strong>{item.authorName}</strong> (
                      {item.authorEmail} · {item.department}) ·{" "}
                      {formatDateCR(item.createdAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.status !== "revisado" && (
                      <button
                        type="button"
                        onClick={() => setStatus(item.id, "revisado")}
                        className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-[11px] font-bold text-blue-700 hover:bg-blue-100 cursor-pointer"
                      >
                        Marcar en revisión
                      </button>
                    )}
                    {item.status !== "resuelto" && (
                      <button
                        type="button"
                        onClick={() => setStatus(item.id, "resuelto")}
                        className="rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        Marcar resuelto
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        AdminStateService.deletePlatformFeedback(item.id);
                        setItems(AdminStateService.getPlatformFeedbacks());
                      }}
                      className="rounded-xl border border-[#EAE5DB] bg-white px-2.5 py-1.5 text-[11px] font-bold text-neutral-500 hover:border-red-300 hover:text-red-600 cursor-pointer"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>

                {item.requestedSectionName && (
                  <div className="rounded-xl border border-purple-200 bg-purple-50/70 px-3.5 py-2 text-xs text-purple-900">
                    <strong>Nueva sección solicitada:</strong>{" "}
                    {item.requestedSectionName}
                  </div>
                )}

                <p className="text-xs sm:text-sm text-[#374151] leading-relaxed whitespace-pre-wrap">
                  {item.description}
                </p>

                {item.attachmentName && (
                  <div className="rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2] p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#121316]">
                        Adjunto: {item.attachmentName}{" "}
                        {item.attachmentSizeLabel
                          ? `(${item.attachmentSizeLabel})`
                          : ""}
                      </span>
                      {item.attachmentDataUrl && (
                        <a
                          href={item.attachmentDataUrl}
                          download={item.attachmentName}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#EAE5DB] bg-white px-3 py-1 text-[11px] font-bold text-[#121316] hover:border-[#F05A28]"
                        >
                          <MaterialIcon name="download" size={14} />
                          <span>Descargar archivo</span>
                        </a>
                      )}
                    </div>
                    {isImage && item.attachmentDataUrl && (
                      <a
                        href={item.attachmentDataUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="block max-w-md overflow-hidden rounded-xl border border-[#EAE5DB] bg-white"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.attachmentDataUrl}
                          alt={item.attachmentName}
                          className="max-h-72 w-auto object-contain"
                        />
                      </a>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
