"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import {
  COSTA_RICA_TIMEZONE,
  evaluateEntryWindow,
  formatTime12hCR,
  formatTime12hLocal,
  getCostaRicaNow,
} from "@/src/lib/time/costaRicaTime";
import { AdminStateService } from "@/src/services/adminStateService";
import {
  INITIAL_ATTENDANCE_CONFIG,
  type AttendanceConfig,
  type AttendanceDailyCode,
  type AttendanceRecord,
  type AttendanceShift,
  type LateMotivo,
} from "@/src/services/adminTypes";

interface AttendanceCheckInPanelProps {
  userEmail: string;
  userName: string;
  userRole: "pasante" | "lider" | "superadmin";
  userDepartment: string;
}

const TIMEZONE_OPTIONS = [
  { label: "Mi zona automática", value: "AUTO" },
  { label: "Costa Rica / GT / SV / MX (UTC-6)", value: "America/Costa_Rica" },
  { label: "Panamá / Colombia / Perú (UTC-5)", value: "America/Bogota" },
  { label: "Venezuela (UTC-4)", value: "America/Caracas" },
  { label: "Argentina / Chile / Uruguay (UTC-3)", value: "America/Argentina/Buenos_Aires" },
  { label: "España (CET/CEST)", value: "Europe/Madrid" },
];

const LATE_MOTIVOS: LateMotivo[] = [
  "Transporte",
  "Salud",
  "Conectividad",
  "Personal",
  "Otro",
];

function getCurrentWeekDatesCR(crYear: number, crMonth: number, crDay: number) {
  const ref = new Date(crYear, crMonth, crDay);
  const mondayOffset = (ref.getDay() + 6) % 7;
  const monday = new Date(crYear, crMonth, crDay - mondayOffset);
  const names = ["Lun", "Mar", "Mié", "Jue", "Vie"];
  return names.map((label, i) => {
    const d = new Date(
      monday.getFullYear(),
      monday.getMonth(),
      monday.getDate() + i
    );
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
      2,
      "0"
    )}-${String(d.getDate()).padStart(2, "0")}`;
    return { label, dayNum: d.getDate(), dateStr };
  });
}

export function AttendanceCheckInPanel({
  userEmail,
  userName,
  userRole,
  userDepartment,
}: AttendanceCheckInPanelProps) {
  const [crClock, setCrClock] = useState(() => getCostaRicaNow());
  const [activeShift, setActiveShift] = useState<AttendanceShift>(() => {
    const cr = getCostaRicaNow();
    return cr.hour >= 11 ? "afternoon" : "morning";
  });
  const [selectedTz, setSelectedTz] = useState<string>("AUTO");
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const [config, setConfig] = useState<AttendanceConfig>(
    INITIAL_ATTENDANCE_CONFIG
  );
  const [codes, setCodes] = useState<AttendanceDailyCode[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);

  // Horario especial y registro tardío
  const [isSpecialSchedule, setIsSpecialSchedule] = useState(false);
  const [specialDetail, setSpecialDetail] = useState("");
  const [lateMotivo, setLateMotivo] = useState<LateMotivo>("Transporte");
  const [lateDescription, setLateDescription] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  useEffect(() => {
    const sync = () => {
      setConfig(AdminStateService.getAttendanceConfig());
      setCodes(AdminStateService.getAttendanceCodes());
      setRecords(AdminStateService.getAttendanceRecords());
    };
    const t = window.setTimeout(sync, 0);
    const unsub = AdminStateService.subscribeLiveState(sync, 1800);
    const clockId = window.setInterval(() => setCrClock(getCostaRicaNow()), 1000);
    return () => {
      window.clearTimeout(t);
      window.clearInterval(clockId);
      unsub();
    };
  }, []);

  const resolvedTz = useMemo(() => {
    if (selectedTz !== "AUTO") return selectedTz;
    if (typeof Intl !== "undefined") {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || COSTA_RICA_TIMEZONE;
    }
    return COSTA_RICA_TIMEZONE;
  }, [selectedTz]);

  const windowEval = useMemo(
    () => evaluateEntryWindow(crClock, activeShift, config),
    [activeShift, config, crClock]
  );

  const expectedCode = useMemo(() => {
    return (
      codes.find(
        (c) => c.date === crClock.dateStr && c.shift === activeShift
      )?.code || ""
    );
  }, [activeShift, codes, crClock.dateStr]);

  const myTodayRecord = useMemo(() => {
    return (
      records.find(
        (r) =>
          r.date === crClock.dateStr &&
          r.shift === activeShift &&
          r.userEmail.toLowerCase() === userEmail.toLowerCase()
      ) || null
    );
  }, [activeShift, crClock.dateStr, records, userEmail]);

  const weekDays = useMemo(
    () => getCurrentWeekDatesCR(crClock.year, crClock.month, crClock.day),
    [crClock.day, crClock.month, crClock.year]
  );

  const myMonthTardies = useMemo(() => {
    const prefix = `${crClock.year}-${String(crClock.month + 1).padStart(2, "0")}`;
    return records.filter(
      (r) =>
        r.userEmail.toLowerCase() === userEmail.toLowerCase() &&
        r.date.startsWith(prefix) &&
        r.status === "tardia"
    ).length;
  }, [crClock.month, crClock.year, records, userEmail]);

  const localNowFormatted = useMemo(() => {
    return formatTime12hLocal(crClock.dateStr, crClock.hhmm, resolvedTz);
  }, [crClock.dateStr, crClock.hhmm, resolvedTz]);

  function handleDigitChange(index: number, value: string) {
    const clean = value.replace(/\D/g, "");
    if (!clean) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }

    // Soportar pegar los 6 dígitos de golpe
    if (clean.length > 1) {
      const next = [...digits];
      for (let i = 0; i < 6; i++) {
        if (index + i < 6 && clean[i]) {
          next[index + i] = clean[i];
        }
      }
      setDigits(next);
      const focusIdx = Math.min(5, index + clean.length - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = clean[0];
    setDigits(next);
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleDigitKeyDown(
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  function handleSubmitOnTimeOrSpecial(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const entered = digits.join("");
    if (entered.length < 6) {
      setFeedback({
        type: "error",
        text: "Ingresa los 6 dígitos del código compartido por Capital Humano.",
      });
      return;
    }
    if (!expectedCode || entered !== expectedCode) {
      setFeedback({
        type: "error",
        text: "El código ingresado no coincide con el código activo de hoy.",
      });
      return;
    }
    if (isSpecialSchedule && !specialDetail.trim()) {
      setFeedback({
        type: "error",
        text: "Indica el detalle de tu horario especial para que Capital Humano lo tenga presente.",
      });
      return;
    }

    const isLateTime =
      windowEval.status === "late" || windowEval.status === "closed";

    AdminStateService.recordAttendance({
      date: crClock.dateStr,
      shift: activeShift,
      userEmail,
      userName,
      userRole,
      department: userDepartment || "Sin asignar",
      checkInTimeCR: crClock.hhmm,
      checkInLocalTime: `${localNowFormatted} (${resolvedTz})`,
      status: isSpecialSchedule
        ? "horario_especial"
        : isLateTime
        ? "tardia"
        : "a_tiempo",
      delayMinutes: isLateTime ? windowEval.delayMinutes : 0,
      specialSchedule: isSpecialSchedule,
      specialScheduleDetail: isSpecialSchedule ? specialDetail.trim() : undefined,
      codeUsed: entered,
    });

    setDigits(["", "", "", "", "", ""]);
    setFeedback({
      type: "success",
      text: isSpecialSchedule
        ? "Entrada registrada con Horario Especial y código validado."
        : "¡Asistencia registrada a tiempo!",
    });
  }

  function handleSubmitLate(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    if (!lateDescription.trim()) {
      setFeedback({
        type: "error",
        text: "Describe brevemente la razón de tu tardía para que Capital Humano pueda revisarla.",
      });
      return;
    }

    AdminStateService.recordAttendance({
      date: crClock.dateStr,
      shift: activeShift,
      userEmail,
      userName,
      userRole,
      department: userDepartment || "Sin asignar",
      checkInTimeCR: crClock.hhmm,
      checkInLocalTime: `${localNowFormatted} (${resolvedTz})`,
      status: "tardia",
      delayMinutes: windowEval.delayMinutes,
      lateReasonCategory: lateMotivo,
      lateReasonDetail: lateDescription.trim(),
      specialSchedule: false,
    });

    setLateDescription("");
    setFeedback({
      type: "success",
      text: "Registro tardío enviado a Capital Humano en tiempo real.",
    });
  }

  const isWindowOpen = windowEval.status === "open";
  const isLateOrClosed =
    windowEval.status === "late" || windowEval.status === "closed";

  return (
    <div className="space-y-6 pb-10">
      {/* Cabecera */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
            {crClock.formattedDate} · HORA CR {crClock.formattedClock}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#121316]">
            Registro de asistencia · {userName.split(" ")[0]}
          </h1>
          <p className="mt-1 text-xs text-[#6C707A]">
            Ventana de entrada puntual: 15 min antes y 15 min después (30 min totales, hora Costa Rica).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedTz}
            onChange={(e) => setSelectedTz(e.target.value)}
            aria-label="Seleccionar zona horaria local"
            className="rounded-xl border border-[#E5DFD5] bg-white px-3 py-2 text-xs font-bold text-[#121316]"
          >
            {TIMEZONE_OPTIONS.map((tz) => (
              <option key={tz.value} value={tz.value}>
                {tz.label}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-xl border border-[#E5DFD5] bg-white p-1">
            <button
              type="button"
              onClick={() => {
                setActiveShift("morning");
                setFeedback(null);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                activeShift === "morning"
                  ? "bg-[#121316] text-white"
                  : "text-neutral-600"
              }`}
            >
              Mañana · {formatTime12hCR(config.morningEntryTime)}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveShift("afternoon");
                setFeedback(null);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                activeShift === "afternoon"
                  ? "bg-[#121316] text-white"
                  : "text-neutral-600"
              }`}
            >
              Tarde · {formatTime12hCR(config.afternoonEntryTime)}
            </button>
          </div>
        </div>
      </div>

      {/* Conversión automática de horario internacional */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-[#EAE5DB] bg-white px-5 py-3.5 text-xs shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-extrabold text-[#F05A28]">
            Ventana CR: {formatTime12hCR(windowEval.openHHMM)} –{" "}
            {formatTime12hCR(windowEval.closeHHMM)}
          </span>
          <span className="text-neutral-400">·</span>
          <span className="font-bold text-[#121316]">
            Tu hora local ({resolvedTz}):{" "}
            {formatTime12hLocal(crClock.dateStr, windowEval.openHHMM, resolvedTz)}{" "}
            –{" "}
            {formatTime12hLocal(crClock.dateStr, windowEval.closeHHMM, resolvedTz)}
          </span>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold shrink-0 ${
            isWindowOpen
              ? "bg-emerald-100 text-emerald-700"
              : isLateOrClosed
              ? "bg-orange-100 text-[#F05A28]"
              : "bg-neutral-100 text-neutral-700"
          }`}
        >
          ●{" "}
          {isWindowOpen
            ? "Ventana abierta"
            : isLateOrClosed
            ? "Ventana cerrada (Registro tardío)"
            : `Abre en ${windowEval.minutesUntilOpen} min`}
        </span>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2.5 rounded-2xl border p-4 text-xs font-bold ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          <MaterialIcon
            name={feedback.type === "success" ? "check_circle" : "error"}
            size={18}
            filled
          />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* UNA SOLA SECCIÓN DIVIDIDA EN 2 PARTES */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* PARTE 1 (7 cols): Código del día (Imagen 3) o Registro tardío / Horario especial (Imagen 4) */}
        <div className="xl:col-span-7 rounded-3xl border border-[#EAE5DB] bg-white p-6 sm:p-8 shadow-sm flex flex-col justify-center">
          {myTodayRecord ? (
            <div className="mx-auto max-w-md text-center space-y-4 py-8">
              <div
                className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl text-white shadow-md ${
                  myTodayRecord.status === "a_tiempo"
                    ? "bg-emerald-500"
                    : myTodayRecord.status === "horario_especial"
                    ? "bg-purple-600"
                    : "bg-[#F05A28]"
                }`}
              >
                <MaterialIcon name="check_circle" size={32} filled />
              </div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
                ASISTENCIA REGISTRADA ·{" "}
                {activeShift === "morning" ? "MAÑANA" : "TARDE"}
              </p>
              <h2 className="text-2xl font-black text-[#121316]">
                {myTodayRecord.status === "a_tiempo"
                  ? "¡Entrada a tiempo!"
                  : myTodayRecord.status === "horario_especial"
                  ? "Entrada con Horario Especial"
                  : "Registro tardío enviado"}
              </h2>
              <p className="text-xs text-[#6C707A]">
                Registrado a las{" "}
                <strong>{formatTime12hCR(myTodayRecord.checkInTimeCR)}</strong>{" "}
                (tu hora local: {myTodayRecord.checkInLocalTime}).
              </p>
              {myTodayRecord.specialScheduleDetail && (
                <div className="rounded-2xl border border-purple-200 bg-purple-50 p-3 text-xs font-semibold text-purple-800">
                  Horario especial: {myTodayRecord.specialScheduleDetail}
                </div>
              )}
              {myTodayRecord.lateReasonDetail && (
                <div className="rounded-2xl border border-orange-200 bg-orange-50 p-3 text-xs font-semibold text-orange-800">
                  Motivo ({myTodayRecord.lateReasonCategory}):{" "}
                  {myTodayRecord.lateReasonDetail}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {/* Toggle de Horario Especial siempre accesible */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-purple-200 bg-purple-50/70 p-4">
                <div>
                  <p className="text-xs font-extrabold text-purple-950">
                    ¿Tienes Horario Especial autorizado?
                  </p>
                  <p className="text-[11px] text-purple-800">
                    Si ingresas fuera de la ventana por horario especial, actívalo para ingresar el código del día y explicar tu horario.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 border border-purple-200 text-xs font-extrabold text-purple-900 cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={isSpecialSchedule}
                    onChange={(e) => {
                      setIsSpecialSchedule(e.target.checked);
                      setFeedback(null);
                    }}
                    className="h-4 w-4 accent-purple-600"
                  />
                  <span>Horario especial</span>
                </label>
              </div>

              {/* Si la ventana está abierta O tiene Horario Especial -> Formulario de 6 dígitos */}
              {isWindowOpen || isSpecialSchedule ? (
                <form
                  onSubmit={handleSubmitOnTimeOrSpecial}
                  className="space-y-5 text-center py-2"
                >
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-neutral-400">
                      {isSpecialSchedule
                        ? "HORARIO ESPECIAL · CÓDIGO DEL DÍA"
                        : "CÓDIGO DEL DÍA"}
                    </span>
                    <h2 className="mt-1 text-xl font-black text-[#121316]">
                      Escribe los 6 dígitos
                    </h2>
                  </div>

                  <div className="flex justify-center gap-2 sm:gap-3">
                    {digits.map((d, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          inputRefs.current[idx] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={d}
                        onChange={(e) => handleDigitChange(idx, e.target.value)}
                        onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                        aria-label={`Dígito ${idx + 1}`}
                        className={`h-14 w-11 sm:h-16 sm:w-14 rounded-2xl border-2 text-center font-mono text-2xl font-black outline-none transition-all ${
                          d
                            ? "border-[#F05A28] bg-[#FFF8F4] text-[#121316]"
                            : "border-[#E5DFD5] bg-white text-[#121316] focus:border-[#121316]"
                        }`}
                      />
                    ))}
                  </div>

                  {isSpecialSchedule && (
                    <div className="text-left max-w-md mx-auto">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-purple-900 mb-1">
                        Detalle de tu horario especial
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ej: Horario universitario · ingreso a las 2:00 p. m. CR"
                        value={specialDetail}
                        onChange={(e) => setSpecialDetail(e.target.value)}
                        className="w-full rounded-xl border border-purple-200 bg-purple-50/40 px-3.5 py-2.5 text-xs text-[#121316] outline-none focus:border-purple-600"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    className="inline-flex items-center justify-center rounded-2xl bg-[#F05A28] px-8 py-3 text-xs font-extrabold text-white shadow-md hover:bg-[#E04D1B] transition-colors cursor-pointer"
                  >
                    {isSpecialSchedule
                      ? "Registrar con Horario Especial"
                      : "Registrar entrada"}
                  </button>

                  <p className="text-[11px] text-[#6C707A]">
                    El código se valida contra tu cuenta y la sesión en curso de Zoom.
                  </p>
                </form>
              ) : isLateOrClosed ? (
                /* Ventana cerrada -> Registro tardío obligatorio con razón */
                <form onSubmit={handleSubmitLate} className="space-y-4">
                  <div className="rounded-2xl border border-[#F05A28]/30 bg-[#FFF5EF] px-4 py-3 text-xs font-bold text-[#9A3412]">
                    La ventana puntual ({formatTime12hCR(windowEval.openHHMM)} –{" "}
                    {formatTime12hCR(windowEval.closeHHMM)}) ya cerró. Llegas{" "}
                    {windowEval.delayMinutes} min tarde; el código normal está bloqueado y debes registrar tu tardía con motivo.
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2] p-3">
                      <span className="text-[10px] font-bold uppercase text-neutral-500 block">
                        Hora de llegada (CR)
                      </span>
                      <span className="font-mono text-sm font-black text-[#121316]">
                        {crClock.formattedClock}
                      </span>
                    </div>
                    <div className="rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2] p-3">
                      <span className="text-[10px] font-bold uppercase text-neutral-500 block">
                        Minutos de retraso
                      </span>
                      <span className="font-mono text-sm font-black text-[#F05A28]">
                        +{windowEval.delayMinutes} min
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#121316] mb-2">
                      Motivo de tardía
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {LATE_MOTIVOS.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setLateMotivo(m)}
                          className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                            lateMotivo === m
                              ? "bg-[#121316] text-white"
                              : "border border-[#E5DFD5] bg-white text-neutral-700 hover:border-[#F05A28]"
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#121316] mb-1">
                      Descripción / Razón del retraso
                    </label>
                    <textarea
                      rows={3}
                      required
                      placeholder="Explica brevemente el motivo para Capital Humano..."
                      value={lateDescription}
                      onChange={(e) => setLateDescription(e.target.value)}
                      className="w-full rounded-2xl border border-[#E5DFD5] bg-[#FAF7F2]/60 p-3 text-xs text-[#121316] outline-none focus:border-[#F05A28] resize-none"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="rounded-2xl bg-[#F05A28] px-6 py-3 text-xs font-bold text-white shadow-md hover:bg-[#E04D1B] transition-colors cursor-pointer"
                    >
                      Registrar tardía
                    </button>
                  </div>
                </form>
              ) : (
                /* Antes de abrir la ventana puntual */
                <div className="mx-auto max-w-md py-10 text-center space-y-3">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FAF7F2] border border-[#EAE5DB] text-[#F05A28]">
                    <MaterialIcon name="schedule" size={28} />
                  </div>
                  <h2 className="text-xl font-black text-[#121316]">
                    La ventana aún no abre
                  </h2>
                  <p className="text-xs text-[#6C707A] leading-relaxed">
                    El código de asistencia se habilita 15 minutos antes de la entrada ({formatTime12hCR(windowEval.openHHMM)} / tu hora local{" "}
                    {formatTime12hLocal(crClock.dateStr, windowEval.openHHMM, resolvedTz)}). Faltan{" "}
                    <strong>{windowEval.minutesUntilOpen} min</strong>.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* PARTE 2 (5 cols): Ventana de registro + Mi semana + Cómo funciona */}
        <div className="xl:col-span-5 space-y-5">
          {/* Card oscura Ventana de Registro (Imagen 3) */}
          <div className="rounded-3xl bg-[#131418] p-6 text-white shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-neutral-400">
                  VENTANA DE REGISTRO
                </p>
                <p className="mt-1 font-mono text-3xl font-black text-white">
                  {isWindowOpen
                    ? `${String(windowEval.minutesRemainingToClose).padStart(
                        2,
                        "0"
                      )}:${String(
                        windowEval.secondsRemainingToClose % 60
                      ).padStart(2, "0")}`
                    : isLateOrClosed
                    ? "Cerrada"
                    : `${windowEval.minutesUntilOpen} min`}
                </p>
                <p className="text-[11px] text-neutral-400">
                  {isWindowOpen
                    ? "restantes para cerrar a tiempo"
                    : isLateOrClosed
                    ? "Pasó a registro tardío"
                    : "para abrir la ventana puntual"}
                </p>
              </div>
              <div className="text-right text-[11px]">
                <span className="text-neutral-400 block">Abre (CR)</span>
                <span className="font-mono font-bold text-white">
                  {formatTime12hCR(windowEval.openHHMM)}
                </span>
                <span className="text-neutral-400 block mt-1.5">Cierra (CR)</span>
                <span className="font-mono font-bold text-white">
                  {formatTime12hCR(windowEval.closeHHMM)}
                </span>
              </div>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#F05A28] transition-all duration-500"
                style={{ width: `${windowEval.progressPercent}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] font-mono text-neutral-400">
              <span>{formatTime12hCR(windowEval.openHHMM)}</span>
              <span className="text-neutral-200">
                Ahora {crClock.formattedClock}
              </span>
              <span>{formatTime12hCR(windowEval.closeHHMM)}</span>
            </div>
          </div>

          {/* Card Mi Semana (Imagen 3) */}
          <div className="rounded-3xl border border-[#EAE5DB] bg-white p-5 shadow-xs space-y-4">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-400">
              MI SEMANA
            </p>
            <div className="grid grid-cols-5 gap-2">
              {weekDays.map((wd) => {
                const dayRec = records.find(
                  (r) =>
                    r.date === wd.dateStr &&
                    r.shift === activeShift &&
                    r.userEmail.toLowerCase() === userEmail.toLowerCase()
                );
                const isToday = wd.dateStr === crClock.dateStr;
                return (
                  <div
                    key={wd.dateStr}
                    className={`rounded-2xl border p-2 text-center ${
                      isToday
                        ? "border-[#F05A28] bg-[#FFF8F4]"
                        : "border-[#EAE5DB] bg-[#FAF7F2]/60"
                    }`}
                  >
                    <p className="text-[10px] font-bold text-neutral-500">
                      {wd.label} {wd.dayNum}
                    </p>
                    <p className="mt-1 font-mono text-[10px] font-bold text-[#121316]">
                      {dayRec ? dayRec.checkInTimeCR : "—"}
                    </p>
                    <p
                      className={`mt-1 text-[9px] font-extrabold ${
                        dayRec?.status === "a_tiempo"
                          ? "text-emerald-600"
                          : dayRec?.status === "horario_especial"
                          ? "text-purple-600"
                          : dayRec?.status === "tardia"
                          ? "text-[#F05A28]"
                          : "text-neutral-400"
                      }`}
                    >
                      {dayRec?.status === "a_tiempo"
                        ? "● A tiempo"
                        : dayRec?.status === "horario_especial"
                        ? "● Especial"
                        : dayRec?.status === "tardia"
                        ? "● Tardía"
                        : isToday
                        ? "● Pend."
                        : "—"}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between border-t border-[#F1ECE2] pt-3 text-xs">
              <div>
                <span className="text-[10px] text-neutral-400 block">
                  Tardías este mes
                </span>
                <span className="text-lg font-black text-[#F05A28]">
                  {myMonthTardies}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-neutral-400 block">
                  Tu hora local
                </span>
                <span className="font-mono text-sm font-black text-[#121316]">
                  {localNowFormatted}
                </span>
              </div>
            </div>
          </div>

          {/* Card ¿Cómo funciona? (Imagen 4) */}
          <div className="rounded-3xl bg-[#131418] p-5 text-white shadow-md space-y-2.5 text-xs">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-400">
              ¿CÓMO FUNCIONA?
            </p>
            <div className="flex items-center gap-2.5">
              <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300 shrink-0">
                {formatTime12hCR(windowEval.openHHMM).replace(" CR", "")} –{" "}
                {formatTime12hCR(windowEval.closeHHMM)}
              </span>
              <span className="text-neutral-300">
                Ingresas el código de 6 dígitos y quedas a tiempo.
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="rounded-full bg-[#F05A28]/20 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#F05A28] shrink-0">
                Después de cerrar
              </span>
              <span className="text-neutral-300">
                Se bloquea el código normal; registras tardía con motivo (o código + Horario Especial).
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
