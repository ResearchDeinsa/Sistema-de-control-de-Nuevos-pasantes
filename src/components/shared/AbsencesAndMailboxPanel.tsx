"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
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

const ABSENCE_CAUSE_OPTIONS: {
  id: Exclude<AbsenceCategory, "Sin especificar">;
  badgeClass: string;
}[] = [
  { id: "Estudio", badgeClass: "bg-amber-600 text-white" },
  { id: "Enfermedad", badgeClass: "bg-emerald-600 text-white" },
  { id: "Personal", badgeClass: "bg-blue-500 text-white" },
  { id: "Técnico", badgeClass: "bg-neutral-500 text-white" },
  { id: "Trabajo", badgeClass: "bg-purple-500 text-white" },
  { id: "Asueto", badgeClass: "bg-indigo-700 text-white" },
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
  const [activeTab, setActiveTab] = useState<"ausencias" | "buzon">("ausencias");

  useEffect(() => {
    const t = window.setTimeout(() => {
      if (
        typeof window !== "undefined" &&
        window.location.hash === "#buzon-quejas"
      ) {
        setActiveTab("buzon");
      }
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  // Formulario de ausencias
  const [absCollabId, setAbsCollabId] = useState("");
  const [absFullName, setAbsFullName] = useState(userName || "");
  const [absCategory, setAbsCategory] =
    useState<AbsenceCategory>("Sin especificar");
  const [absDate, setAbsDate] = useState<string>(todayCR);
  const [absShift, setAbsShift] = useState<
    "morning" | "afternoon" | "full_day" | "opcional"
  >("opcional");
  const [absCause, setAbsCause] = useState("");
  const [attachmentName, setAttachmentName] = useState<string | undefined>();
  const [attachmentType, setAttachmentType] = useState<string | undefined>();
  const [attachmentDataUrl, setAttachmentDataUrl] = useState<
    string | undefined
  >();
  const [absError, setAbsError] = useState<string | null>(null);
  const [absSentNotice, setAbsSentNotice] = useState(false);
  const [myAbsences, setMyAbsences] = useState<AbsenceReport[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Buzón de sugerencias, quejas y modificaciones
  const [mailCollabId, setMailCollabId] = useState("");
  const [mailFullName, setMailFullName] = useState(userName || "");
  const [mailType, setMailType] =
    useState<SuggestionMailboxItem["type"]>("Sugerencia");
  const [mailTopic, setMailTopic] = useState("");
  const [mailSubject, setMailSubject] = useState("");
  const [mailMessage, setMailMessage] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [mailAttachmentName, setMailAttachmentName] = useState<
    string | undefined
  >();
  const [mailAttachmentType, setMailAttachmentType] = useState<
    string | undefined
  >();
  const [mailAttachmentDataUrl, setMailAttachmentDataUrl] = useState<
    string | undefined
  >();
  const [mailSentNotice, setMailSentNotice] = useState(false);
  const mailFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (userName && (!absFullName || !mailFullName)) {
      const t = window.setTimeout(() => {
        if (!absFullName) setAbsFullName(userName);
        if (!mailFullName) setMailFullName(userName);
      }, 0);
      return () => window.clearTimeout(t);
    }
  }, [absFullName, mailFullName, userName]);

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

  function readAttachmentFile(
    e: React.ChangeEvent<HTMLInputElement>,
    inputRef: React.RefObject<HTMLInputElement | null>,
    onLoaded: (payload: { name: string; type: string; dataUrl?: string }) => void
  ) {
    setAbsError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setAbsError("El archivo o imagen no debe superar los 2 MB.");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      onLoaded({
        name: file.name,
        type: file.type || "application/octet-stream",
        dataUrl: typeof reader.result === "string" ? reader.result : undefined,
      });
    };
    reader.readAsDataURL(file);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    readAttachmentFile(e, fileInputRef, ({ name, type, dataUrl }) => {
      setAttachmentName(name);
      setAttachmentType(type);
      setAttachmentDataUrl(dataUrl);
    });
  }

  function handleMailFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    readAttachmentFile(e, mailFileInputRef, ({ name, type, dataUrl }) => {
      setMailAttachmentName(name);
      setMailAttachmentType(type);
      setMailAttachmentDataUrl(dataUrl);
    });
  }

  function handleClearFile() {
    setAttachmentName(undefined);
    setAttachmentType(undefined);
    setAttachmentDataUrl(undefined);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleClearMailFile() {
    setMailAttachmentName(undefined);
    setMailAttachmentType(undefined);
    setMailAttachmentDataUrl(undefined);
    if (mailFileInputRef.current) mailFileInputRef.current.value = "";
  }

  function handleSubmitAbsence(e: React.FormEvent) {
    e.preventDefault();
    setAbsError(null);
    if (!absCollabId.trim() || !absFullName.trim() || !absCause.trim()) {
      setAbsError("Completa los campos obligatorios: ID, Nombre completo y Descripción.");
      return;
    }

    AdminStateService.submitAbsence({
      collaboratorId: absCollabId.trim(),
      date: absDate || todayCR,
      shift: absShift,
      category: absCategory,
      cause: absCause.trim(),
      userEmail,
      userName: absFullName.trim(),
      userRole,
      department: userDepartment || "Sin asignar",
      attachmentName,
      attachmentType,
      attachmentDataUrl,
    });

    setAbsCollabId("");
    setAbsCategory("Sin especificar");
    setAbsCause("");
    handleClearFile();
    setAbsSentNotice(true);
    window.setTimeout(() => setAbsSentNotice(false), 3500);
  }

  function handleSubmitMailbox(e: React.FormEvent) {
    e.preventDefault();
    setAbsError(null);
    if (!mailSubject.trim() || !mailMessage.trim()) {
      setAbsError("Completa el asunto y el mensaje antes de enviar.");
      return;
    }
    if (!isAnonymous && (!mailCollabId.trim() || !mailFullName.trim())) {
      setAbsError(
        "Si no es anónimo, completa tu ID y Nombre completo (o activa Envío anónimo)."
      );
      return;
    }

    AdminStateService.submitSuggestion({
      collaboratorId: isAnonymous ? undefined : mailCollabId.trim(),
      type: mailType,
      topic: mailTopic.trim() || "General",
      subject: mailSubject.trim(),
      message: mailMessage.trim(),
      isAnonymous,
      authorEmail: isAnonymous ? undefined : userEmail,
      authorName: isAnonymous ? undefined : mailFullName.trim(),
      department: isAnonymous ? undefined : userDepartment,
      attachmentName: mailAttachmentName,
      attachmentType: mailAttachmentType,
      attachmentDataUrl: mailAttachmentDataUrl,
    });

    setMailCollabId("");
    setMailTopic("");
    setMailSubject("");
    setMailMessage("");
    handleClearMailFile();
    setMailSentNotice(true);
    window.setTimeout(() => setMailSentNotice(false), 3500);
  }

  return (
    <div className="space-y-6 pb-10">
      {(absSentNotice || mailSentNotice || absError) && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-2xl border px-4 py-3 text-xs font-bold shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-top-2 ${
            absError
              ? "border-red-500/40 bg-[#131418]/95 text-red-300"
              : "border-emerald-500/40 bg-[#131418]/95 text-white"
          }`}
        >
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
              absError
                ? "bg-red-500/20 text-red-400"
                : "bg-emerald-500/20 text-emerald-400"
            }`}
          >
            <MaterialIcon
              name={absError ? "error" : "check_circle"}
              size={18}
              filled
            />
          </span>
          <span className="flex-1 leading-snug">
            {absError
              ? absError
              : absSentNotice
              ? "Ausencia enviada en tiempo real a Capital Humano."
              : "Mensaje enviado en tiempo real al buzón confidencial de Capital Humano."}
          </span>
          <button
            type="button"
            onClick={() => {
              setAbsError(null);
              setAbsSentNotice(false);
              setMailSentNotice(false);
            }}
            aria-label="Cerrar notificación"
            className="rounded-lg p-1 text-neutral-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <MaterialIcon name="close" size={14} />
          </button>
        </div>
      )}

      {/* Cabecera */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#121316]">
            {activeTab === "ausencias"
              ? "Formulario de Ausencias"
              : "Buzón de sugerencias, quejas y mejoras"}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#6C707A]">
            {activeTab === "ausencias"
              ? "Reporta una ausencia a tus sesiones indicando fecha, jornada y motivo para Capital Humano en tiempo real."
              : "Haznos llegar sugerencias, quejas, felicitaciones o mejoras de forma segura y confidencial en tiempo real."}
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#EAE5DB] bg-white p-1.5 shadow-xs self-start lg:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab("ausencias")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              activeTab === "ausencias"
                ? "bg-[#121316] text-white shadow-sm"
                : "text-neutral-600 hover:bg-[#FAF7F2] hover:text-[#121316]"
            }`}
          >
            Formulario de Ausencias
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("buzon")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              activeTab === "buzon"
                ? "bg-[#F05A28] text-white shadow-sm"
                : "text-neutral-600 hover:bg-[#FAF7F2] hover:text-[#121316]"
            }`}
          >
            Buzón de sugerencias y quejas
          </button>
        </div>
      </div>

      {/* SECCIÓN 1: FORMULARIO DE AUSENCIAS + INSTRUCCIONES */}
      {activeTab === "ausencias" && (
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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Columna izquierda: Imagen oficial + Resumen alineado */}
          <div className="lg:col-span-6 flex flex-col gap-4 h-full">
            <div className="rounded-2xl border border-[#E5DFD5] bg-[#FAF7F2] p-4 space-y-3">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-500">
                Guía de opciones del menú
              </p>
              <div className="overflow-hidden rounded-xl border border-[#EAE5DB] bg-white">
                <Image
                  src="/images/guia-ausencias.png"
                  alt="Instrucciones y guía de opciones del menú de ausencias"
                  width={920}
                  height={580}
                  className="w-full h-auto object-contain"
                  priority
                />
              </div>
            </div>

            <div className="flex-1 rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2]/70 p-4 flex flex-col justify-between gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#F05A28]">
                    Estado de tus reportes
                  </p>
                  <p className="mt-0.5 text-xs text-[#6C707A]">
                    Capital Humano recibe tus ausencias y comprobantes al instante.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs font-extrabold">
                  <span className="rounded-xl border border-[#E5DFD5] bg-white px-3 py-1.5 text-[#121316]">
                    Enviadas: {myAbsences.length}
                  </span>
                  <span className="rounded-xl bg-emerald-100 px-3 py-1.5 text-emerald-700">
                    Revisadas:{" "}
                    {myAbsences.filter((a) => a.status === "revisada").length}
                  </span>
                </div>
              </div>
              <p className="border-t border-[#EAE5DB] pt-2.5 text-[11px] text-[#6C707A]">
                Campos obligatorios: <strong className="text-[#121316]">ID</strong>,{" "}
                <strong className="text-[#121316]">Nombre completo</strong> y{" "}
                <strong className="text-[#121316]">Descripción</strong>.
              </p>
            </div>
          </div>

          {/* Columna derecha: Formulario interactivo */}
          <div className="lg:col-span-6 h-full">
            <form
              onSubmit={handleSubmitAbsence}
              className="h-full rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2]/70 p-5 sm:p-6 space-y-4"
            >
              <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-[#121316]">
                  Reportar ausencia ahora
                </h3>
                <span className="text-[10px] font-bold text-[#F05A28]">
                  * Campos obligatorios: ID, Nombre y Descripción
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#121316] mb-1">
                    ID *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: 1-1234-5678 / Código"
                    value={absCollabId}
                    onChange={(e) => setAbsCollabId(e.target.value)}
                    className="w-full rounded-xl border border-[#E5DFD5] bg-white px-3 py-2 text-xs font-semibold text-[#121316] outline-none focus:border-[#F05A28]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#121316] mb-1">
                    Nombre completo *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Tu nombre completo"
                    value={absFullName}
                    onChange={(e) => setAbsFullName(e.target.value)}
                    className="w-full rounded-xl border border-[#E5DFD5] bg-white px-3 py-2 text-xs font-semibold text-[#121316] outline-none focus:border-[#F05A28]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                    Escoge la causa (opcional)
                  </label>
                  {absCategory !== "Sin especificar" && (
                    <button
                      type="button"
                      onClick={() => setAbsCategory("Sin especificar")}
                      className="text-[10px] font-bold text-neutral-500 hover:text-[#F05A28] cursor-pointer"
                    >
                      Quitar selección
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ABSENCE_CAUSE_OPTIONS.map((cat) => {
                    const active = absCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() =>
                          setAbsCategory(active ? "Sin especificar" : cat.id)
                        }
                        className={`rounded-full px-3 py-1 text-xs font-bold transition-all cursor-pointer ${
                          active
                            ? `${cat.badgeClass} ring-2 ring-[#121316] ring-offset-1`
                            : `${cat.badgeClass} opacity-65 hover:opacity-100`
                        }`}
                      >
                        {cat.id}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#121316] mb-1">
                  Descripción / ¿Qué sucedió? *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Describe brevemente el motivo o situación de tu ausencia..."
                  value={absCause}
                  onChange={(e) => setAbsCause(e.target.value)}
                  className="w-full rounded-xl border border-[#E5DFD5] bg-white p-3 text-xs text-[#121316] outline-none focus:border-[#F05A28] resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-neutral-500 mb-1">
                    Fecha (opcional)
                  </label>
                  <input
                    type="date"
                    value={absDate}
                    onChange={(e) => setAbsDate(e.target.value)}
                    className="w-full rounded-xl border border-[#E5DFD5] bg-white px-3 py-2 text-xs font-semibold text-[#121316]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-neutral-500 mb-1">
                    Jornada (opcional)
                  </label>
                  <select
                    value={absShift}
                    onChange={(e) =>
                      setAbsShift(
                        e.target.value as
                          | "morning"
                          | "afternoon"
                          | "full_day"
                          | "opcional"
                      )
                    }
                    className="w-full rounded-xl border border-[#E5DFD5] bg-white px-3 py-2 text-xs font-semibold text-[#121316]"
                  >
                    <option value="opcional">Opcional / Sin especificar</option>
                    <option value="morning">Mañana</option>
                    <option value="afternoon">Tarde</option>
                    <option value="full_day">Día completo</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-neutral-500 mb-1">
                  Subir imagen o archivo de soporte (opcional)
                </label>
                <div className="rounded-xl border border-dashed border-[#D6CEC2] bg-white p-3 text-xs space-y-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,.pdf,.doc,.docx,.txt"
                    onChange={handleFileChange}
                    className="block w-full text-[11px] text-neutral-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#121316] file:px-3 file:py-1.5 file:text-[11px] file:font-bold file:text-white hover:file:bg-[#F05A28] file:cursor-pointer cursor-pointer"
                  />
                  {attachmentName && (
                    <div className="flex items-center justify-between gap-2 rounded-lg bg-[#FAF7F2] px-2.5 py-1.5">
                      <span className="truncate font-bold text-[#121316]">
                        {attachmentName}
                      </span>
                      <button
                        type="button"
                        onClick={handleClearFile}
                        className="shrink-0 text-[11px] font-bold text-red-600 hover:underline cursor-pointer"
                      >
                        Quitar
                      </button>
                    </div>
                  )}
                  {attachmentDataUrl &&
                    attachmentType?.startsWith("image/") && (
                      <div className="overflow-hidden rounded-lg border border-[#EAE5DB] max-h-32">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={attachmentDataUrl}
                          alt="Vista previa de comprobante"
                          className="h-28 w-full object-contain bg-[#FAF7F2]"
                        />
                      </div>
                    )}
                </div>
              </div>

              </div>

              <button
                type="submit"
                className="w-full rounded-2xl bg-[#F05A28] py-3 text-xs font-extrabold text-white shadow-sm hover:bg-[#E04D1B] transition-colors cursor-pointer"
              >
                Enviar formulario de ausencia
              </button>
            </form>
          </div>
        </div>

        {myAbsences.length > 0 && (
          <div className="rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2]/50 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-500">
                Mis ausencias enviadas ({myAbsences.length})
              </p>
              <span className="rounded-full bg-white border border-[#EAE5DB] px-2.5 py-0.5 text-[10px] font-bold text-[#F05A28]">
                En vivo
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-60 overflow-y-auto pr-1">
              {myAbsences.map((a) => (
                <div
                  key={a.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-[#EAE5DB] bg-white p-3 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-bold text-[#121316] truncate">
                      {a.collaboratorId ? `ID ${a.collaboratorId} · ` : ""}
                      {a.category}
                    </p>
                    <p className="text-[10px] font-semibold text-neutral-400">
                      {a.date}
                    </p>
                    <p className="line-clamp-2 text-[11px] text-neutral-600">
                      {a.cause}
                      {a.attachmentName ? ` · 📎 ${a.attachmentName}` : ""}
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
      </section>
      )}

      {/* SECCIÓN 2: BUZÓN DE SUGERENCIAS, QUEJAS Y MODIFICACIONES */}
      {activeTab === "buzon" && (
        <section
          id="buzon-quejas"
          className="rounded-3xl border border-[#EAE5DB] bg-white p-6 sm:p-8 shadow-sm space-y-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F1EDE5] pb-4">
            <div>
              <h2 className="text-lg font-extrabold text-[#121316]">
                Buzón de sugerencias, quejas y mejoras
              </h2>
              <p className="text-xs text-[#6C707A] mt-0.5">
                Tu opinión nos ayuda a mejorar. Puedes proponer qué modificar o qué implementar de nuevo, con tu nombre o de forma anónima.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-1 text-[11px] font-bold text-[#121316]">
              <MaterialIcon name="bolt" size={13} className="text-[#F05A28]" />
              Recepción en vivo · Capital Humano
            </span>
          </div>

          <form onSubmit={handleSubmitMailbox} className="space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-7 rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2]/60 p-4 flex flex-col justify-between gap-2.5">
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#6C707A]">
                  Tipo de mensaje
                </label>
                <div className="flex flex-wrap gap-2">
                  {MAILBOX_TYPES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setMailType(t)}
                      className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                        mailType === t
                          ? "bg-[#121316] text-white shadow-sm"
                          : "border border-[#E5DFD5] bg-white text-neutral-700 hover:border-[#F05A28] hover:text-[#121316]"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <label
                className={`lg:col-span-5 rounded-2xl border p-4 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                  isAnonymous
                    ? "border-[#F05A28]/40 bg-[#FFF7F3]"
                    : "border-[#EAE5DB] bg-[#FAF7F2]/60"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#F05A28] shrink-0"
                  />
                  <div>
                    <span className="text-xs font-extrabold text-[#121316] block">
                      Enviar de forma anónima
                    </span>
                    <span className="text-[11px] text-[#6C707A] leading-snug block mt-0.5">
                      {isAnonymous
                        ? "ID y Nombre quedan bloqueados y no se guardan."
                        : "Ingresa tu ID y Nombre para dar seguimiento."}
                    </span>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                    isAnonymous
                      ? "bg-[#121316] text-white"
                      : "bg-white border border-[#E5DFD5] text-neutral-600"
                  }`}
                >
                  {isAnonymous ? "Anónimo" : "Identificado"}
                </span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="flex items-center justify-between text-[11px] font-bold text-[#121316] mb-1.5">
                  <span>ID {!isAnonymous && "*"}</span>
                  {isAnonymous && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-neutral-400">
                      <MaterialIcon name="lock" size={11} />
                      Bloqueado
                    </span>
                  )}
                </label>
                <input
                  type="text"
                  disabled={isAnonymous}
                  required={!isAnonymous}
                  placeholder={
                    isAnonymous
                      ? "Bloqueado en modo anónimo"
                      : "Ej: 1-1234-5678 / Código"
                  }
                  value={isAnonymous ? "" : mailCollabId}
                  onChange={(e) => setMailCollabId(e.target.value)}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-xs outline-none transition-colors ${
                    isAnonymous
                      ? "border-[#EAE5DB] bg-neutral-100 text-neutral-400 cursor-not-allowed"
                      : "border-[#E5DFD5] bg-[#FAF7F2]/80 text-[#121316] focus:border-[#F05A28]"
                  }`}
                />
              </div>

              <div>
                <label className="flex items-center justify-between text-[11px] font-bold text-[#121316] mb-1.5">
                  <span>Nombre completo {!isAnonymous && "*"}</span>
                  {isAnonymous && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-neutral-400">
                      <MaterialIcon name="lock" size={11} />
                      Bloqueado
                    </span>
                  )}
                </label>
                <input
                  type="text"
                  disabled={isAnonymous}
                  required={!isAnonymous}
                  placeholder={
                    isAnonymous
                      ? "Bloqueado en modo anónimo"
                      : "Tu nombre completo"
                  }
                  value={isAnonymous ? "" : mailFullName}
                  onChange={(e) => setMailFullName(e.target.value)}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-xs outline-none transition-colors ${
                    isAnonymous
                      ? "border-[#EAE5DB] bg-neutral-100 text-neutral-400 cursor-not-allowed"
                      : "border-[#E5DFD5] bg-[#FAF7F2]/80 text-[#121316] focus:border-[#F05A28]"
                  }`}
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#121316] mb-1.5">
                  Área o tema (opcional)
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
                <label className="block text-[11px] font-bold text-[#121316] mb-1.5">
                  Asunto *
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

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-7 flex flex-col">
                <label className="block text-[11px] font-bold text-[#121316] mb-1.5">
                  Mensaje (quejas, qué modificar o qué quieres de nuevo) *
                </label>
                <textarea
                  rows={5}
                  required
                  placeholder="Cuéntanos con detalle qué pasó, qué se puede modificar o qué te gustaría ver nuevo..."
                  value={mailMessage}
                  onChange={(e) => setMailMessage(e.target.value)}
                  className="w-full flex-1 rounded-xl border border-[#E5DFD5] bg-[#FAF7F2]/80 p-3.5 text-xs text-[#121316] outline-none focus:border-[#F05A28] resize-none"
                />
              </div>

              <div className="lg:col-span-5 flex flex-col">
                <label className="block text-[11px] font-bold text-[#121316] mb-1.5">
                  Subir archivo, imagen o evidencia (opcional)
                </label>
                <div className="flex-1 rounded-xl border border-dashed border-[#D6CEC2] bg-[#FAF7F2]/50 p-4 text-xs flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-[11px] text-[#6C707A]">
                      <MaterialIcon
                        name="upload_file"
                        size={16}
                        className="text-[#F05A28]"
                      />
                      <span>Imágenes, PDF, Word o TXT (máx. 2 MB)</span>
                    </div>
                    <input
                      ref={mailFileInputRef}
                      type="file"
                      accept="image/*,.pdf,.doc,.docx,.txt"
                      onChange={handleMailFileChange}
                      className="block w-full text-[11px] text-neutral-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#121316] file:px-3 file:py-1.5 file:text-[11px] file:font-bold file:text-white hover:file:bg-[#F05A28] file:cursor-pointer cursor-pointer"
                    />
                  </div>

                  {mailAttachmentName ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 border border-[#EAE5DB]">
                        <span className="truncate font-bold text-[#121316]">
                          {mailAttachmentName}
                        </span>
                        <button
                          type="button"
                          onClick={handleClearMailFile}
                          className="shrink-0 text-[11px] font-bold text-red-600 hover:underline cursor-pointer"
                        >
                          Quitar
                        </button>
                      </div>
                      {mailAttachmentDataUrl &&
                        mailAttachmentType?.startsWith("image/") && (
                          <div className="overflow-hidden rounded-lg border border-[#EAE5DB] max-h-28">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={mailAttachmentDataUrl}
                              alt="Vista previa adjunto del buzón"
                              className="h-24 w-full object-contain bg-white"
                            />
                          </div>
                        )}
                    </div>
                  ) : (
                    <p className="text-[11px] text-neutral-400">
                      Ningún archivo seleccionado.
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-[11px] text-[#6C707A]">
                {isAnonymous
                  ? "Modo anónimo activo: tu identidad no se registrará al enviar."
                  : "Los campos marcados con * son obligatorios."}
              </p>
              <button
                type="submit"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-[#F05A28] px-7 py-3 text-xs font-extrabold text-white shadow-sm hover:bg-[#E04D1B] transition-colors cursor-pointer"
              >
                <MaterialIcon name="send" size={15} />
                Enviar mensaje
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
