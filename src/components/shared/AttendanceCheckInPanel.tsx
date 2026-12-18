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
  type SpecialScheduleGrant,
} from "@/src/services/adminTypes";
import { formatShiftLabel } from "./SpecialScheduleControlTab";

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
  const [specialSchedules, setSpecialSchedules] = useState<
    SpecialScheduleGrant[]
  >([]);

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
      setSpecialSchedules(AdminStateService.getSpecialSchedules());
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

  const activeSpecialGrant = useMemo(() => {
    const clean = (userEmail || "").trim().toLowerCase();
    if (!clean) return null;
    return (
      specialSchedules.find((g) => {
        if (!g.active || g.kind !== "horario_especial") return false;
        const t = (g.targetEmail || "").trim().toLowerCase();
        if (t !== "all" && t !== clean) return false;
        if (crClock.dateStr < g.startDate || crClock.dateStr > g.endDate) {
          return false;
        }
        return g.shift === "both" || g.shift === activeShift;
      }) || null
    );
  }, [activeShift, crClock.dateStr, specialSchedules, userEmail]);

  const activePermisoGrant = useMemo(() => {
    const clean = (userEmail || "").trim().toLowerCase();
    if (!clean) return null;
    return (
      specialSchedules.find((g) => {
        if (!g.active || g.kind !== "permiso") return false;
        const t = (g.targetEmail || "").trim().toLowerCase();
        if (t !== "all" && t !== clean) return false;
        if (crClock.dateStr < g.startDate || crClock.dateStr > g.endDate) {
          return false;
        }
        return g.shift === "both" || g.shift === activeShift;
      }) || null
    );
  }, [activeShift, crClock.dateStr, specialSchedules, userEmail]);

  const effectiveSpecialSchedule = Boolean(activeSpecialGrant) || isSpecialSchedule;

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
    if (!activeSpecialGrant && isSpecialSchedule && !specialDetail.trim()) {
      setFeedback({
        type: "error",
        text: "Indica el detalle de tu horario especial para que Capital Humano lo tenga presente.",
      });
      return;
    }

    const isLateTime =
      windowEval.status === "late" || windowEval.status === "closed";

    const computedSpecialDetail = activeSpecialGrant
      ? `${activeSpecialGrant.justification} · Asignado por: ${activeSpecialGrant.assignedByName}`
      : isSpecialSchedule
      ? specialDetail.trim()
      : undefined;

    AdminStateService.recordAttendance({
      date: crClock.dateStr,
      shift: activeShift,
      userEmail,
      userName,
      userRole,
      department: userDepartment || "Sin asignar",
      checkInTimeCR: crClock.hhmm,
      checkInLocalTime: `${localNowFormatted} (${resolvedTz})`,
      status: effectiveSpecialSchedule
        ? "horario_especial"
        : isLateTime
        ? "tardia"
        : "a_tiempo",
      delayMinutes: isLateTime ? windowEval.delayMinutes : 0,
      specialSchedule: effectiveSpecialSchedule,
      specialScheduleDetail: computedSpecialDetail,
      codeUsed: entered,
    });

    setDigits(["", "", "", "", "", ""]);
    setFeedback({
      type: "success",
      text: effectiveSpecialSchedule
        ? "Entrada registrada con Horario Especial y código validado."
        : "¡Asistencia registrada a tiempo!",
    });
  }

  function handleConfirmPermisoAttendance() {
    if (!activePermisoGrant) return;
    setFeedback(null);
    AdminStateService.recordAttendance({
      date: crClock.dateStr,
      shift: activeShift,
      userEmail,
      userName,
      userRole,
      department: userDepartment || "Sin asignar",
      checkInTimeCR: crClock.hhmm,
      checkInLocalTime: `${localNowFormatted} (${resolvedTz})`,
      status: "horario_especial",
      delayMinutes: 0,
      specialSchedule: true,
      specialScheduleDetail: `Permiso (${
        activePermisoGrant.durationLabel || formatShiftLabel(activePermisoGrant.shift)
      }): ${activePermisoGrant.justification} · Asignado por: ${
        activePermisoGrant.assignedByName
      }`,
      codeUsed: "PERMISO",
    });
    setFeedback({
      type: "success",
      text: `Asistencia registrada con permiso autorizado por ${activePermisoGrant.assignedByName}.`,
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
    <div className="space-y-5 pb-10">
      {/* Cabecera compacta sin duplicar datos */}
      <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[#EAE5DB] bg-white px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#6C707A] shadow-2xs">
            <span className="h-1.5 w-1.5 rounded-full bg-[#F05A28] animate-pulse" />
            <span>
              {userDepartment || "General"} · HORA CR {crClock.formattedClock}
            </span>
          </div>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#121316]">
            Registro de asistencia · {userName.split(" ")[0]}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedTz}
            onChange={(e) => setSelectedTz(e.target.value)}
            aria-label="Seleccionar zona horaria local"
            className="rounded-xl border border-[#E5DFD5] bg-white px-3.5 py-2 text-xs font-bold text-[#121316] shadow-2xs outline-none focus:border-[#F05A28] cursor-pointer"
          >
            {TIMEZONE_OPTIONS.map((tz) => (
              <option key={tz.value} value={tz.value}>
                {tz.label}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-xl border border-[#E5DFD5] bg-white p-1 shadow-2xs">
            <button
              type="button"
              onClick={() => {
                setActiveShift("morning");
                setFeedback(null);
              }}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                activeShift === "morning"
                  ? "bg-[#131418] text-white shadow-xs"
                  : "text-neutral-600 hover:text-[#121316]"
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
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                activeShift === "afternoon"
                  ? "bg-[#131418] text-white shadow-xs"
                  : "text-neutral-600 hover:text-[#121316]"
              }`}
            >
              Tarde · {formatTime12hCR(config.afternoonEntryTime)}
            </button>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2.5 rounded-2xl border p-4 text-xs font-bold shadow-xs ${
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

      {/* LAYOUT COMPACTO Y EQUILIBRADO */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* COLUMNA IZQUIERDA (7 cols): Registro */}
        <div className="xl:col-span-7 rounded-3xl border border-[#EAE5DB] bg-white shadow-sm overflow-hidden flex flex-col">
          {/* Franja superior oscura con estado + switch de horario especial */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#131418] via-[#1C1E26] to-[#241A16] px-6 py-4 text-white">
            <div className="flex items-center gap-2.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold ${
                  myTodayRecord
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                    : isWindowOpen
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                    : isLateOrClosed
                    ? "bg-[#F05A28]/25 text-[#FF9B75] border border-[#F05A28]/40"
                    : "bg-white/10 text-neutral-200 border border-white/15"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    myTodayRecord || isWindowOpen
                      ? "bg-emerald-400 animate-pulse"
                      : isLateOrClosed
                      ? "bg-[#F05A28]"
                      : "bg-neutral-400"
                  }`}
                />
                {myTodayRecord
                  ? "Registrado"
                  : isWindowOpen
                  ? "Ventana abierta"
                  : isLateOrClosed
                  ? "Registro tardío"
                  : `Abre en ${windowEval.minutesUntilOpen} min`}
              </span>
              <span className="text-xs font-bold text-neutral-300">
                Jornada {activeShift === "morning" ? "Mañana" : "Tarde"}
              </span>
            </div>

            {!myTodayRecord && (
              activeSpecialGrant ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/50 bg-violet-500/25 px-3 py-1.5 text-[11px] font-extrabold text-violet-100">
                  <MaterialIcon name="verified" size={14} />
                  <span>Tienes Horario Especial</span>
                </span>
              ) : (
                <label
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-extrabold cursor-pointer transition-colors ${
                    isSpecialSchedule
                      ? "border-violet-400/50 bg-violet-500/25 text-violet-100"
                      : "border-white/15 bg-white/10 text-neutral-200 hover:bg-white/15"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSpecialSchedule}
                    onChange={(e) => {
                      setIsSpecialSchedule(e.target.checked);
                      setFeedback(null);
                    }}
                    className="h-3.5 w-3.5 accent-violet-400"
                  />
                  <span>Horario especial</span>
                </label>
              )
            )}
          </div>

          {/* Cuerpo centrado sin espacios muertos */}
          <div className="attendance-checkin-body flex-1 p-5 sm:p-6 flex flex-col justify-center gap-4 bg-gradient-to-b from-[#FAF7F2]/60 to-white">
            {!myTodayRecord && activePermisoGrant && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/90 p-4 text-left space-y-2 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                    <MaterialIcon name="verified_user" size={12} />
                    Tienes un Permiso autorizado
                  </span>
                  <span className="text-[11px] font-bold text-emerald-900">
                    Del {activePermisoGrant.startDate} al {activePermisoGrant.endDate} ·{" "}
                    {activePermisoGrant.durationLabel || formatShiftLabel(activePermisoGrant.shift)}
                  </span>
                </div>
                <p className="text-xs font-semibold text-emerald-950">
                  Justificación: {activePermisoGrant.justification}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] font-bold text-emerald-800">
                    Asignado por: {activePermisoGrant.assignedByName}
                  </span>
                  <button
                    type="button"
                    onClick={handleConfirmPermisoAttendance}
                    className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-emerald-700 transition-colors cursor-pointer"
                  >
                    Registrar con permiso autorizado
                  </button>
                </div>
              </div>
            )}

            {!myTodayRecord && activeSpecialGrant && (
              <div className="rounded-2xl border border-violet-200 bg-violet-50/90 p-4 text-left space-y-1.5 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-600 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                    <MaterialIcon name="schedule" size={12} />
                    Tienes Horario Especial
                  </span>
                  <span className="text-[11px] font-bold text-violet-900">
                    Del {activeSpecialGrant.startDate} al {activeSpecialGrant.endDate} · Jornada:{" "}
                    {formatShiftLabel(activeSpecialGrant.shift)}
                  </span>
                </div>
                <p className="text-xs font-semibold text-violet-950">
                  Justificación: {activeSpecialGrant.justification}
                </p>
                <p className="text-[11px] font-bold text-violet-800">
                  Asignado por: {activeSpecialGrant.assignedByName} · No necesitas completar nada adicional.
                </p>
              </div>
            )}

            {myTodayRecord ? (
              <div className="rounded-2xl border border-[#EAE5DB] bg-white p-6 text-center space-y-3.5 shadow-2xs">
                <div
                  className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-md ${
                    myTodayRecord.status === "a_tiempo"
                      ? "bg-emerald-500"
                      : myTodayRecord.status === "horario_especial"
                      ? "bg-violet-600"
                      : "bg-[#F05A28]"
                  }`}
                >
                  <MaterialIcon name="check_circle" size={28} filled />
                </div>
                <div>
                  <h2 className="text-xl font-black text-[#121316]">
                    {myTodayRecord.status === "a_tiempo"
                      ? "¡Entrada a tiempo!"
                      : myTodayRecord.status === "horario_especial"
                      ? "Entrada con Horario Especial"
                      : "Tardía registrada"}
                  </h2>
                  <p className="mt-1 text-xs text-[#6C707A]">
                    {formatTime12hCR(myTodayRecord.checkInTimeCR)} ·{" "}
                    {myTodayRecord.checkInLocalTime}
                  </p>
                </div>
                {myTodayRecord.specialScheduleDetail && (
                  <div className="rounded-xl border border-violet-200 bg-violet-50 p-3 text-xs font-semibold text-violet-900">
                    {myTodayRecord.specialScheduleDetail}
                  </div>
                )}
                {myTodayRecord.lateReasonDetail && (
                  <div className="rounded-xl border border-orange-200 bg-orange-50 p-3 text-xs font-semibold text-orange-900">
                    {myTodayRecord.lateReasonCategory}:{" "}
                    {myTodayRecord.lateReasonDetail}
                  </div>
                )}
              </div>
            ) : isWindowOpen || effectiveSpecialSchedule ? (
              <form
                onSubmit={handleSubmitOnTimeOrSpecial}
                className="space-y-5 text-center"
              >
                <div>
                  <span
                    className={`inline-flex rounded-full px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.18em] ${
                      effectiveSpecialSchedule
                        ? "bg-violet-100 text-violet-800"
                        : "bg-[#F05A28]/10 text-[#F05A28]"
                    }`}
                  >
                    {effectiveSpecialSchedule ? "Horario especial" : "Código del día"}
                  </span>
                  <h2 className="mt-2 text-xl font-black text-[#121316]">
                    Ingresa los 6 dígitos de Zoom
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
                      className={`h-14 w-11 sm:h-16 sm:w-14 rounded-2xl border-2 text-center font-mono text-2xl font-black shadow-2xs outline-none transition-all ${
                        d
                          ? "border-[#F05A28] bg-[#FFF5EF] text-[#121316] ring-2 ring-[#F05A28]/15"
                          : "border-[#E5DFD5] bg-white text-[#121316] focus:border-[#121316]"
                      }`}
                    />
                  ))}
                </div>

                {!activeSpecialGrant && isSpecialSchedule && (
                  <div className="text-left max-w-md mx-auto">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-violet-900 mb-1.5">
                      Detalle de horario especial *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ej: Horario universitario · ingreso a las 2:00 p. m. CR"
                      value={specialDetail}
                      onChange={(e) => setSpecialDetail(e.target.value)}
                      className="w-full rounded-xl border border-violet-200 bg-white px-3.5 py-2.5 text-xs text-[#121316] outline-none focus:border-violet-600"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-[#F05A28] px-9 py-3 text-xs font-extrabold text-white shadow-md hover:bg-[#E04D1B] transition-colors cursor-pointer"
                >
                  <MaterialIcon name="how_to_reg" size={16} />
                  {effectiveSpecialSchedule
                    ? "Registrar con Horario Especial"
                    : "Registrar entrada"}
                </button>
              </form>
            ) : isLateOrClosed ? (
              <form onSubmit={handleSubmitLate} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#F05A28]/30 bg-[#FFF5EF] px-4 py-2.5">
                  <span className="text-xs font-bold text-[#9A3412]">
                    Código normal bloqueado · Ventana cerrada
                  </span>
                  <span className="rounded-full bg-[#F05A28] px-3 py-0.5 font-mono text-[11px] font-black text-white">
                    +{windowEval.delayMinutes} min retraso
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-[#121316] mb-2">
                    Motivo de tardía
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {LATE_MOTIVOS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setLateMotivo(m)}
                        className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                          lateMotivo === m
                            ? "bg-[#131418] text-white shadow-xs"
                            : "border border-[#E5DFD5] bg-white text-neutral-700 hover:border-[#F05A28]"
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-[#121316] mb-1.5">
                    Razón del retraso *
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Explica brevemente qué sucedió..."
                    value={lateDescription}
                    onChange={(e) => setLateDescription(e.target.value)}
                    className="w-full rounded-xl border border-[#E5DFD5] bg-white p-3 text-xs text-[#121316] outline-none focus:border-[#F05A28] resize-none"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-[#F05A28] px-8 py-3 text-xs font-extrabold text-white shadow-md hover:bg-[#E04D1B] transition-colors cursor-pointer"
                  >
                    <MaterialIcon name="send" size={15} />
                    Registrar tardía
                  </button>
                </div>
              </form>
            ) : (
              <div className="py-6 text-center space-y-3">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF5EF] border border-[#F05A28]/25 text-[#F05A28]">
                  <MaterialIcon name="schedule" size={24} />
                </div>
                <h2 className="text-lg font-black text-[#121316]">
                  Abre en {windowEval.minutesUntilOpen} minutos
                </h2>
                <p className="text-xs text-[#6C707A]">
                  El código se habilita a las{" "}
                  <strong className="text-[#121316]">
                    {formatTime12hLocal(
                      crClock.dateStr,
                      windowEval.openHHMM,
                      resolvedTz
                    )}
                  </strong>{" "}
                  (tu hora local).
                </p>
              </div>
            )}
          </div>
        </div>

        {/* COLUMNA DERECHA (5 cols): Ventana + Mi semana */}
        <div className="xl:col-span-5 flex flex-col gap-5">
          {/* Card oscura Ventana de Registro (único lugar de conversión horaria) */}
          <div className="rounded-3xl bg-gradient-to-br from-[#131418] via-[#1B1D24] to-[#231917] p-5 text-white shadow-lg border border-white/10 space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
                  VENTANA DE REGISTRO
                </p>
                <p className="mt-1 font-mono text-3xl font-black text-white leading-none">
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
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.05] px-3 py-2 text-right text-[11px] space-y-0.5">
                <p className="font-mono font-bold text-white">
                  CR: {formatTime12hCR(windowEval.openHHMM).replace(" CR", "")} –{" "}
                  {formatTime12hCR(windowEval.closeHHMM)}
                </p>
                <p className="font-mono text-neutral-300">
                  Local:{" "}
                  {formatTime12hLocal(
                    crClock.dateStr,
                    windowEval.openHHMM,
                    resolvedTz
                  )}{" "}
                  –{" "}
                  {formatTime12hLocal(
                    crClock.dateStr,
                    windowEval.closeHHMM,
                    resolvedTz
                  )}
                </p>
              </div>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  isWindowOpen
                    ? "bg-gradient-to-r from-emerald-400 to-[#F05A28]"
                    : "bg-[#F05A28]"
                }`}
                style={{ width: `${windowEval.progressPercent}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-neutral-400">
              <span>{resolvedTz}</span>
              <span className="font-mono font-bold text-white">
                Tu hora: {localNowFormatted}
              </span>
            </div>
          </div>

          {/* Card Mi Semana */}
          <div className="flex-1 rounded-3xl border border-[#EAE5DB] bg-white p-5 shadow-sm flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between border-b border-[#F1ECE2] pb-3">
              <h3 className="text-sm font-extrabold text-[#121316]">
                Mi semana · {activeShift === "morning" ? "Mañana" : "Tarde"}
              </h3>
              <span className="rounded-full bg-[#FFF5EF] border border-[#F05A28]/25 px-2.5 py-0.5 text-[11px] font-extrabold text-[#F05A28]">
                Tardías mes: {myMonthTardies}
              </span>
            </div>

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
                    className={`rounded-2xl border p-2.5 text-center transition-colors ${
                      isToday
                        ? "border-[#F05A28] bg-[#FFF5EF]"
                        : "border-[#EAE5DB] bg-[#FAF7F2]/70"
                    }`}
                  >
                    <p
                      className={`text-[10px] font-extrabold ${
                        isToday ? "text-[#F05A28]" : "text-neutral-500"
                      }`}
                    >
                      {wd.label} {wd.dayNum}
                    </p>
                    <p className="mt-1.5 font-mono text-[10px] font-bold text-[#121316]">
                      {dayRec ? dayRec.checkInTimeCR : "—"}
                    </p>
                    <p
                      className={`mt-1 text-[9px] font-extrabold ${
                        dayRec?.status === "a_tiempo"
                          ? "text-emerald-600"
                          : dayRec?.status === "horario_especial"
                          ? "text-violet-600"
                          : dayRec?.status === "tardia"
                          ? "text-[#F05A28]"
                          : isToday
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
          </div>
        </div>
      </div>
    </div>
  );
}
