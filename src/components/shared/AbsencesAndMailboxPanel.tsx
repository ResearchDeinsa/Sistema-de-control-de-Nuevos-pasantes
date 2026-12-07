"use client";

import React, { useEffect, useMemo, useState } from "react";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import { getCostaRicaNow } from "@/src/lib/time/costaRicaTime";
import { AdminStateService } from "@/src/services/adminStateService";
import type {
  AbsenceCategory,
  AbsenceReport,
  SuggestionMailboxItem,
} from "@/src/services/adminTypes";

interface AbsencesAndMailboxPanelProps {
  userEmail: string;
  userName: string;
  userRole: "pasante" | "lider" | "superadmin";
  userDepartment: string;
}

const ABSENCE_CATEGORIES: {
  id: AbsenceCategory;
  badgeClass: string;
  description: string;
}[] = [
  {
    id: "Estudio",
    badgeClass: "bg-amber-600 text-white",
    description:
      "Utiliza esta casilla cuando debas ausentarte por motivos de estudio como: clases o exámenes.",
  },
  {
    id: "Enfermedad",
    badgeClass: "bg-emerald-600 text-white",
    description:
      "Utiliza esta casilla cuando debas ausentarte por motivo de enfermedad / citas médicas.",
  },
  {
    id: "Personal",
    badgeClass: "bg-blue-500 text-white",
    description:
      "Utiliza esta casilla cuando tengas un compromiso personal que te impida estar en la sesión.",
  },
  {
    id: "Técnico",
    badgeClass: "bg-neutral-400 text-white",
    description:
      "Utiliza esta casilla cuando tengas problemas técnicos con tu computadora, internet o periféricos.",
  },
  {
    id: "Trabajo",
    badgeClass: "bg-purple-400 text-white",
    description:
      "Utiliza esta casilla cuando debas ausentarte por motivos laborales.",
  },
  {
    id: "Asueto",
    badgeClass: "bg-indigo-700 text-white",
    description:
      "Utiliza esta casilla cuando en tu país exista un asueto nacional.",
  },
];

const MAILBOX_TYPES: SuggestionMailboxItem["type"][] = [
  "Sugerencia",
  "Queja",
  "Felicitación",
  "Modificación / Mejora",
];

export function AbsencesAndMailboxPanel({
  userEmail,
  userName,
  userRole,
  userDepartment,
}: AbsencesAndMailboxPanelProps) {
  const todayCR = useMemo(() => getCostaRicaNow().dateStr, []);

  // Formulario de ausencias
  const [absCategory, setAbsCategory] = useState<AbsenceCategory>("Estudio");
  const [absDate, setAbsDate] = useState<string>(todayCR);
  const [absShift, setAbsShift] = useState<"morning" | "afternoon" | "full_day">(
    "afternoon"
  );
  const [absCause, setAbsCause] = useState("");
  const [absSentNotice, setAbsSentNotice] = useState(false);
  const [myAbsences, setMyAbsences] = useState<AbsenceReport[]>([]);

  // Buzón de sugerencias, quejas y modificaciones
  const [mailType, setMailType] =
    useState<SuggestionMailboxItem["type"]>("Sugerencia");
  const [mailTopic, setMailTopic] = useState("");
  const [mailSubject, setMailSubject] = useState("");
  const [mailMessage, setMailMessage] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [mailSentNotice, setMailSentNotice] = useState(false);

  useEffect(() => {
    const sync = () => {
      const all = AdminStateService.getAbsences();
      setMyAbsences(
        all.filter(
          (a) => a.userEmail.toLowerCase() === userEmail.toLowerCase()
        )
      );
    };
    const t = window.setTimeout(sync, 0);
    const unsub = AdminStateService.subscribeLiveState(sync, 2000);
    return () => {
      window.clearTimeout(t);
      unsub();
    };
  }, [userEmail]);

  function handleSubmitAbsence(e: React.FormEvent) {
    e.preventDefault();
    if (!absCause.trim()) return;

    AdminStateService.submitAbsence({
      date: absDate || todayCR,
      shift: absShift,
      category: absCategory,
      cause: absCause.trim(),
      userEmail,
      userName,
      userRole,
      department: userDepartment || "Sin asignar",
    });

    setAbsCause("");
    setAbsSentNotice(true);
    window.setTimeout(() => setAbsSentNotice(false), 3500);
  }

  function handleSubmitMailbox(e: React.FormEvent) {
    e.preventDefault();
    if (!mailSubject.trim() || !mailMessage.trim()) return;

    AdminStateService.submitSuggestion({
      type: mailType,
      topic: mailTopic.trim() || "General",
      subject: mailSubject.trim(),
      message: mailMessage.trim(),
      isAnonymous,
      authorEmail: isAnonymous ? undefined : userEmail,
      authorName: isAnonymous ? undefined : userName,
      department: isAnonymous ? undefined : userDepartment,
    });

    setMailTopic("");
    setMailSubject("");
    setMailMessage("");
    setMailSentNotice(true);
    window.setTimeout(() => setMailSentNotice(false), 3500);
  }

  return (
    <div className="space-y-6 pb-10">
      {/* Cabecera */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#121316]">
          Ausencias y buzón de sugerencias
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-[#6C707A]">
          Aquí encuentras cómo reportar una ausencia a tus sesiones y cómo hacernos llegar sugerencias, quejas o mejoras de forma segura en tiempo real.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href="#formulario-ausencias"
            className="rounded-full border border-[#E5DFD5] bg-white px-4 py-1.5 text-xs font-bold text-[#121316] hover:border-[#F05A28] hover:text-[#F05A28] transition-colors"
          >
            Formulario de Ausencias
          </a>
          <a
            href="#buzon-quejas"
            className="rounded-full border border-[#E5DFD5] bg-white px-4 py-1.5 text-xs font-bold text-[#121316] hover:border-[#F05A28] hover:text-[#F05A28] transition-colors"
          >
            Buzón de sugerencias y quejas
          </a>
        </div>
      </div>

      {/* SECCIÓN 1: FORMULARIO DE AUSENCIAS + INSTRUCCIONES */}
      <section
        id="formulario-ausencias"
        className="rounded-3xl border border-[#EAE5DB] bg-white p-6 sm:p-8 shadow-sm space-y-6"
      >
        <div>
          <h2 className="text-lg font-extrabold text-[#121316]">
            Formulario de Ausencias
          </h2>
          <p className="text-xs text-[#6C707A]">
            Avisa con anticipación cuando no puedas conectarte a una sesión. Capital Humano recibirá el reporte en tiempo real.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Instrucciones + Finalidad + 6 categorías */}
          <div className="lg:col-span-6 space-y-4">
            <ol className="space-y-2.5 text-xs text-[#121316]">
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F05A28] text-[10px] font-black text-white">
                  1
                </span>
                <span>
                  Selecciona el motivo exacto de tu ausencia según las opciones permitidas.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F05A28] text-[10px] font-black text-white">
                  2
                </span>
                <span>
                  Indica la fecha y la jornada en la que te ausentarás.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F05A28] text-[10px] font-black text-white">
                  3
                </span>
                <span>
                  Explica brevemente qué sucedió y cuál es la causa para organizar los compromisos del equipo.
                </span>
              </li>
            </ol>

            <div className="rounded-2xl border border-[#F05A28]/25 bg-[#FFF5EF] p-4 text-xs text-[#6B3418] leading-relaxed">
              La finalidad es aumentar la eficiencia en la ejecución de tareas dentro de los equipos encargados de cada proyecto, considerando los compromisos de cada integrante.
            </div>

            {/* Tabla de instrucciones oficial (Imagen 8) */}
            <div className="rounded-2xl border border-[#E5DFD5] bg-[#FAF7F2] p-4 space-y-2.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-500">
                Guía de opciones del menú
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ABSENCE_CATEGORIES.map((cat) => (
                  <div
                    key={cat.id}
                    className="rounded-xl border border-[#EAE5DB] bg-white p-2.5 text-[11px] space-y-1"
                  >
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${cat.badgeClass}`}
                    >
                      {cat.id}
                    </span>
                    <p className="text-neutral-600 leading-snug">
                      {cat.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Formulario interactivo en tiempo real */}
          <div className="lg:col-span-6 space-y-4">
            <form
              onSubmit={handleSubmitAbsence}
              className="rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2]/70 p-5 space-y-4"
            >
              <h3 className="text-sm font-extrabold text-[#121316]">
                Reportar ausencia ahora
              </h3>

              {absSentNotice && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-800">
                  <MaterialIcon name="check_circle" size={16} filled />
                  <span>
                    Ausencia enviada en tiempo real a Capital Humano.
                  </span>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-2">
                  Motivo de ausencia
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {ABSENCE_CATEGORIES.map((cat) => {
                    const active = absCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setAbsCategory(cat.id)}
                        className={`rounded-full px-3 py-1 text-xs font-bold transition-all cursor-pointer ${
                          active
                            ? `${cat.badgeClass} ring-2 ring-[#121316] ring-offset-1`
                            : `${cat.badgeClass} opacity-60 hover:opacity-100`
                        }`}
                      >
                        {cat.id}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-neutral-600 mb-1">
                    Fecha
                  </label>
                  <input
                    type="date"
                    required
                    value={absDate}
                    onChange={(e) => setAbsDate(e.target.value)}
                    className="w-full rounded-xl border border-[#E5DFD5] bg-white px-3 py-2 text-xs font-semibold text-[#121316]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-neutral-600 mb-1">
                    Jornada
                  </label>
                  <select
                    value={absShift}
                    onChange={(e) =>
                      setAbsShift(
                        e.target.value as "morning" | "afternoon" | "full_day"
                      )
                    }
                    className="w-full rounded-xl border border-[#E5DFD5] bg-white px-3 py-2 text-xs font-semibold text-[#121316]"
                  >
                    <option value="morning">Mañana</option>
                    <option value="afternoon">Tarde</option>
                    <option value="full_day">Día completo</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-neutral-600 mb-1">
                  ¿Qué sucedió y cuál es la causa?
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Describe brevemente el motivo de tu ausencia..."
                  value={absCause}
                  onChange={(e) => setAbsCause(e.target.value)}
                  className="w-full rounded-xl border border-[#E5DFD5] bg-white p-3 text-xs text-[#121316] outline-none focus:border-[#F05A28] resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-2xl bg-[#F05A28] py-3 text-xs font-extrabold text-white shadow-sm hover:bg-[#E04D1B] transition-colors cursor-pointer"
              >
                Enviar formulario de ausencia
              </button>
            </form>

            {myAbsences.length > 0 && (
              <div className="rounded-2xl border border-[#EAE5DB] bg-white p-4 space-y-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-400">
                  Mis ausencias enviadas ({myAbsences.length})
                </p>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {myAbsences.map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF7F2] px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-[#121316]">
                          {a.date} · {a.category}
                        </span>
                        <p className="truncate text-[11px] text-neutral-500">
                          {a.cause}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          a.status === "revisada"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {a.status === "revisada" ? "Revisada" : "Enviada"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SECCIÓN 2: BUZÓN DE SUGERENCIAS, QUEJAS Y MODIFICACIONES */}
      <section
        id="buzon-quejas"
        className="rounded-3xl border border-[#EAE5DB] bg-white p-6 sm:p-8 shadow-sm space-y-5"
      >
        <div>
          <h2 className="text-lg font-extrabold text-[#121316]">
            Buzón de sugerencias, quejas y mejoras
          </h2>
          <p className="text-xs text-[#6C707A]">
            Tu opinión nos ayuda a mejorar. Puedes proponer qué modificar o qué implementar de nuevo, con tu nombre o de forma anónima.
          </p>
        </div>

        {mailSentNotice && (
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-800">
            <MaterialIcon name="check_circle" size={18} filled />
            <span>
              Mensaje enviado en tiempo real al buzón confidencial de Capital Humano.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSubmitMailbox}
            className="lg:col-span-8 space-y-4"
          >
            <div>
              <label className="block text-[11px] font-bold text-[#121316] mb-2">
                Tipo de mensaje
              </label>
              <div className="flex flex-wrap gap-2">
                {MAILBOX_TYPES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setMailType(t)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                      mailType === t
                        ? "bg-[#121316] text-white"
                        : "border border-[#E5DFD5] bg-white text-neutral-700 hover:border-[#F05A28]"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[#121316] mb-1">
                  Área o tema
                </label>
                <input
                  type="text"
                  placeholder="Ej: Asistencia, plataforma, horarios..."
                  value={mailTopic}
                  onChange={(e) => setMailTopic(e.target.value)}
                  className="w-full rounded-xl border border-[#E5DFD5] bg-[#FAF7F2]/80 px-3.5 py-2.5 text-xs text-[#121316] outline-none focus:border-[#F05A28]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#121316] mb-1">
                  Asunto
                </label>
                <input
                  type="text"
                  required
                  placeholder="Resume tu mensaje"
                  value={mailSubject}
                  onChange={(e) => setMailSubject(e.target.value)}
                  className="w-full rounded-xl border border-[#E5DFD5] bg-[#FAF7F2]/80 px-3.5 py-2.5 text-xs text-[#121316] outline-none focus:border-[#F05A28]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#121316] mb-1">
                Mensaje (quejas, qué modificar o qué quieres de nuevo)
              </label>
              <textarea
                rows={4}
                required
                placeholder="Cuéntanos con detalle qué pasó, qué se puede modificar o qué te gustaría ver nuevo..."
                value={mailMessage}
                onChange={(e) => setMailMessage(e.target.value)}
                className="w-full rounded-xl border border-[#E5DFD5] bg-[#FAF7F2]/80 p-3.5 text-xs text-[#121316] outline-none focus:border-[#F05A28] resize-none"
              />
            </div>

            <label className="flex items-start gap-2.5 rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2] p-3.5 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#F05A28]"
              />
              <div>
                <span className="font-bold text-[#121316] block">
                  Enviar de forma anónima
                </span>
                <span className="text-[11px] text-[#6C707A]">
                  Si lo desactivas, Capital Humano verá tu nombre para darte seguimiento.
                </span>
              </div>
            </label>

            <button
              type="submit"
              className="rounded-2xl bg-[#F05A28] px-6 py-3 text-xs font-extrabold text-white shadow-sm hover:bg-[#E04D1B] transition-colors cursor-pointer"
            >
              Enviar mensaje
            </button>
          </form>

          <div className="lg:col-span-4 rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2] p-5 space-y-3">
            <h3 className="text-xs font-extrabold text-[#121316]">
              Qué pasa con tu mensaje
            </h3>
            <ul className="space-y-2.5 text-xs text-[#4B5563]">
              <li>• Lo revisa únicamente Capital Humano en tiempo real.</li>
              <li>• Los mensajes anónimos no guardan tu nombre ni tu correo.</li>
              <li>
                • Las quejas y reclamos se atienden con prioridad y respeto a la confidencialidad.
              </li>
              <li>• Evita incluir contraseñas o datos sensibles innecesarios.</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
