"use client";

import React, { useState, useEffect } from "react";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import { AdminStateService, SupervisorFeedback } from "@/src/services/adminStateService";

export default function PasanteFeedbackPage() {
  const [feedbacks, setFeedbacks] = useState<SupervisorFeedback[]>([]);
  const [selectedId, setSelectedId] = useState<string>("fb-1");
  const [replyText, setReplyText] = useState("");
  const [sentNotice, setSentNotice] = useState(false);

  useEffect(() => {
    const sync = () => setFeedbacks(AdminStateService.getFeedbacks());
    sync();
    return AdminStateService.subscribeLiveState(sync, 2500);
  }, []);

  const active = feedbacks.find((f) => f.id === selectedId) || feedbacks[0];

  function handleSendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!replyText.trim() || !active) return;

    AdminStateService.addFeedbackReply(active.id, replyText.trim(), true);
    setReplyText("");
    setSentNotice(true);
    setTimeout(() => setSentNotice(false), 3000);
  }

  const approvedCount = feedbacks.filter((f) => f.status === "Aprobado").length;
  const changesCount = feedbacks.filter((f) => f.status === "Cambios solicitados").length;
  const reviewCount = feedbacks.filter((f) => f.status === "En revisión").length;

  return (
    <div className="space-y-6">
      {/* Encabezado Principal (Imagen 8) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
            MI ESPACIO
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#121316] tracking-tight">
            Feedback del supervisor
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-emerald-100 text-emerald-800 px-3 py-1 text-xs font-bold">
            {approvedCount} aprobados
          </span>
          <span className="rounded-full bg-orange-100 text-orange-800 px-3 py-1 text-xs font-bold">
            {changesCount} con cambios
          </span>
          <span className="rounded-full bg-neutral-200 text-neutral-800 px-3 py-1 text-xs font-bold">
            {reviewCount} en revisión
          </span>
        </div>
      </div>

      {sentNotice && (
        <div className="flex items-center gap-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-xs font-bold text-emerald-800 shadow-xs animate-in fade-in">
          <MaterialIcon name="verified_user" size={18} className="text-emerald-600 shrink-0" />
          <span>¡Respuesta enviada al supervisor! Se ha actualizado el hilo de revisión.</span>
        </div>
      )}

      {/* Grid: Lista (5 de 12) + Detalle de Feedback (7 de 12) */}
      {feedbacks.length === 0 ? (
        <div className="rounded-3xl border border-[#EAE5DB] bg-white p-10 text-center space-y-2 shadow-2xs">
          <MaterialIcon name="description" size={32} className="text-neutral-300 mx-auto" />
          <p className="text-sm font-extrabold text-[#121316]">
            Aún no hay revisiones registradas
          </p>
          <p className="text-xs text-neutral-500">
            Cuando entregues una práctica y tu supervisor la califique, el hilo de feedback aparecerá aquí.
          </p>
        </div>
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Lista de Feedbacks */}
        <div className="lg:col-span-5 space-y-2.5">
          {feedbacks.map((item) => (
            <div
              key={item.id}
              onClick={() => setSelectedId(item.id)}
              className={`rounded-2xl border p-4 transition-all cursor-pointer ${
                item.id === selectedId
                  ? "border-[#F05A28] bg-white shadow-md ring-2 ring-[#F05A28]/20"
                  : "border-[#EAE5DB] bg-white hover:bg-[#FAF7F2]"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    item.status === "Aprobado"
                      ? "bg-emerald-100 text-emerald-800"
                      : item.status === "Cambios solicitados"
                      ? "bg-orange-100 text-orange-800"
                      : "bg-neutral-200 text-neutral-800"
                  }`}
                >
                  {item.status}
                </span>
                <span className="text-[10px] text-neutral-400 font-semibold">
                  {item.submittedTimeAgo}
                </span>
              </div>

              <h2 className="text-sm font-black text-[#121316]">{item.title}</h2>
              <p className="text-xs text-neutral-400 mt-0.5">{item.moduleCode}</p>
            </div>
          ))}
        </div>

        {/* Detalle del Feedback (Exacto a Imagen 8) */}
        {active && (
          <div className="lg:col-span-7 rounded-3xl border border-[#EAE5DB] bg-white p-6 sm:p-7 shadow-2xs space-y-5">
            {/* Cabecera y Puntuación Circular */}
            <div className="flex items-start justify-between gap-4 border-b border-[#EAE5DB] pb-4">
              <div>
                <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-[10px] font-bold text-orange-800">
                  {active.status}
                </span>
                <h3 className="text-xl font-black text-[#121316] mt-1.5">
                  {active.title}
                </h3>
                <p className="text-xs text-neutral-400 mt-0.5">
                  {active.moduleCode} · enviado {active.submittedTimeAgo}
                </p>
              </div>

              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-4 border-[#F05A28] bg-orange-50 text-center shadow-xs">
                <div>
                  <span className="block text-lg font-black text-[#F05A28]">
                    {active.score}
                  </span>
                  <span className="block text-[9px] font-bold text-neutral-400 -mt-1">
                    /100
                  </span>
                </div>
              </div>
            </div>

            {/* 3 Criterios con Barras (Funciona, Código limpio, Buenas prácticas) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl bg-[#FAF7F2] border border-[#EAE5DB] p-3">
                <div className="flex justify-between text-[11px] font-bold text-[#121316] mb-1">
                  <span>Funciona</span>
                  <span>{active.criteria.works}/5</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EBE6DC]">
                  <div
                    className="h-full rounded-full bg-[#F05A28]"
                    style={{ width: `${(active.criteria.works / 5) * 100}%` }}
                  />
                </div>
              </div>

              <div className="rounded-2xl bg-[#FAF7F2] border border-[#EAE5DB] p-3">
                <div className="flex justify-between text-[11px] font-bold text-[#121316] mb-1">
                  <span>Código limpio</span>
                  <span>{active.criteria.cleanCode}/5</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EBE6DC]">
                  <div
                    className="h-full rounded-full bg-[#F05A28]"
                    style={{ width: `${(active.criteria.cleanCode / 5) * 100}%` }}
                  />
                </div>
              </div>

              <div className="rounded-2xl bg-[#FAF7F2] border border-[#EAE5DB] p-3">
                <div className="flex justify-between text-[11px] font-bold text-[#121316] mb-1">
                  <span>Buenas prácticas</span>
                  <span>{active.criteria.bestPractices}/5</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EBE6DC]">
                  <div
                    className="h-full rounded-full bg-[#F05A28]"
                    style={{ width: `${(active.criteria.bestPractices / 5) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Conversación */}
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-3">
                Conversación
              </p>

              <div className="space-y-3">
                {active.messages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`rounded-2xl p-4 text-xs leading-relaxed ${
                      m.role === "supervisor"
                        ? "bg-[#FAF7F2] border border-[#EAE5DB]"
                        : "bg-orange-50/70 border border-orange-200/60 ml-4"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1.5 text-[11px] font-bold">
                      <span className="text-[#121316]">{m.author}</span>
                      <span className="text-neutral-400">·</span>
                      <span className="text-neutral-400">{m.time}</span>
                    </div>
                    <p className="text-neutral-800">{m.text}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Formulario Responder */}
            <form onSubmit={handleSendReply} className="pt-3 border-t border-[#EAE5DB] space-y-3">
              <label className="block text-[11px] font-bold uppercase text-[#121316]">
                Responder
              </label>
              <textarea
                rows={3}
                placeholder="Escribe tu respuesta o explica los cambios que hiciste..."
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                className="w-full rounded-2xl border border-[#E5DFD5] bg-[#FAF7F2] p-3 text-xs outline-none focus:bg-white focus:border-[#F05A28]"
              />

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => alert("Función para adjuntar nuevo enlace de repositorio o commit.")}
                  className="rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-xs font-bold text-[#121316] hover:bg-[#F5F0E8] transition-colors"
                >
                  Adjuntar nuevo enlace
                </button>
                <button
                  type="submit"
                  disabled={!replyText.trim()}
                  className="rounded-xl bg-[#F05A28] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#E04D1B] disabled:opacity-40 transition-colors cursor-pointer"
                >
                  Reenviar a revisión
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
      )}
    </div>
  );
}
