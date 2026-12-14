"use client";

import React, { useEffect, useState } from "react";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import { AdminStateService } from "@/src/services/adminStateService";
import {
  INITIAL_ATTENDANCE_CONFIG,
  type AttendanceConfig,
} from "@/src/services/adminTypes";
import {
  evaluateControlSessions,
  getCostaRicaNow,
  type CostaRicaNow,
  type EvaluatedControlSession,
} from "@/src/lib/time/costaRicaTime";

function useLiveAttendanceConfig() {
  const [config, setConfig] = useState<AttendanceConfig>(
    INITIAL_ATTENDANCE_CONFIG
  );

  useEffect(() => {
    const sync = () => setConfig(AdminStateService.getAttendanceConfig());
    const t = window.setTimeout(sync, 0);
    const unsub = AdminStateService.subscribeLiveState(sync, 2500);
    return () => {
      window.clearTimeout(t);
      unsub();
    };
  }, []);

  return config;
}

export function useCostaRicaClock(intervalMs = 1000) {
  const [crNow, setCrNow] = useState<CostaRicaNow | null>(null);

  useEffect(() => {
    const update = () => setCrNow(getCostaRicaNow());
    const initTimer = window.setTimeout(update, 0);
    const id = window.setInterval(update, intervalMs);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(id);
    };
  }, [intervalMs]);

  return crNow;
}

interface ControlSessionToastProps {
  userEmail: string;
  userName: string;
  userDepartment: string;
  userRole: "pasante" | "lider" | "superadmin";
}

export function ControlSessionToast({
  userEmail,
  userName,
  userDepartment,
  userRole,
}: ControlSessionToastProps) {
  const crNow = useCostaRicaClock(5000);
  const attendanceConfig = useLiveAttendanceConfig();
  const [dismissedKeys, setDismissedKeys] = useState<string[]>([]);
  const [addedKey, setAddedKey] = useState<string | null>(null);

  if (!crNow) return null;

  const sessions = evaluateControlSessions(crNow, attendanceConfig);
  const activeSession = sessions.find(
    (s) =>
      s.isAlertActive &&
      !dismissedKeys.includes(`${crNow.dateStr}-${s.id}`)
  );

  if (!activeSession) return null;

  const sessionKey = `${crNow.dateStr}-${activeSession.id}`;
  const isJustAdded = addedKey === sessionKey;

  function handleAddToAgenda() {
    if (!crNow || !activeSession) return;
    const sessionHHMM = `${String(activeSession.hour).padStart(
      2,
      "0"
    )}:${String(activeSession.minute).padStart(2, "0")}`;

    const existing = AdminStateService.getAgenda().some(
      (ev) =>
        ev.date === crNow.dateStr &&
        ev.time === sessionHHMM &&
        ev.title === activeSession.title &&
        ev.authorEmail.toLowerCase() === userEmail.toLowerCase()
    );

    if (!existing) {
      AdminStateService.addAgendaEvent({
        date: crNow.dateStr,
        time: sessionHHMM,
        title: activeSession.title,
        description: activeSession.message,
        type: "equipo",
        department: userDepartment || "Ingeniería - R&D",
        authorName: userName || (userRole === "pasante" ? "Pasante" : "Supervisor"),
        authorEmail: userEmail,
        authorRole: userRole,
        targetPasanteEmail: userRole === "pasante" ? userEmail : "all",
        completed: false,
      });
    }

    setAddedKey(sessionKey);
    window.setTimeout(() => {
      setDismissedKeys((prev) =>
        prev.includes(sessionKey) ? prev : [...prev, sessionKey]
      );
    }, 1200);
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-5 right-5 z-50 w-[calc(100%-2.5rem)] max-w-md rounded-3xl border border-[#F05A28]/45 bg-[#131418]/95 p-4 text-white shadow-[0_24px_60px_rgba(0,0,0,0.45)] backdrop-blur-xl animate-in fade-in"
    >
      <div className="flex items-start gap-3.5">
        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F05A28] text-white shadow-md shadow-[#F05A28]/30">
          <MaterialIcon name="notifications" size={22} filled />
          <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-[#131418] animate-ping" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F05A28]/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#F05A28]">
              Aviso de Sesión de Control
            </span>
            <button
              type="button"
              onClick={() =>
                setDismissedKeys((prev) => [...prev, sessionKey])
              }
              aria-label="Cerrar notificación"
              className="flex h-6 w-6 items-center justify-center rounded-lg text-neutral-400 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <MaterialIcon name="close" size={14} />
            </button>
          </div>

          <h4 className="mt-1.5 text-sm font-extrabold text-white">
            {activeSession.title} · {activeSession.displayTime}
          </h4>
          <p className="mt-1 text-xs leading-relaxed text-neutral-300">
            {activeSession.id === "morning"
              ? `Recordatorio de la mañana (${activeSession.displayTime} hora Centroamérica / Costa Rica). Prepárate para conectarte a la sesión de control.`
              : `Recordatorio de la tarde (${activeSession.displayTime} hora Centroamérica / Costa Rica). Prepárate para conectarte a la sesión de control.`}
          </p>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-400">
              <MaterialIcon name="schedule" size={13} />
              <span>{activeSession.countdownText}</span>
            </span>

            <button
              type="button"
              onClick={handleAddToAgenda}
              disabled={isJustAdded}
              className={`rounded-xl px-3.5 py-1.5 text-[11px] font-bold text-white transition-colors cursor-pointer ${
                isJustAdded
                  ? "bg-emerald-500"
                  : "bg-[#F05A28] hover:bg-[#E04D1B]"
              }`}
            >
              {isJustAdded ? "¡Agregada!" : "Agregar"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ControlSessionPanel({
  variant = "card",
}: {
  variant?: "card" | "compact";
}) {
  const crNow = useCostaRicaClock(1000);
  const attendanceConfig = useLiveAttendanceConfig();

  if (!crNow) {
    return (
      <section className="rounded-2xl border border-[#EAE5DB] bg-white px-4 py-3 shadow-xs">
        <p className="text-xs text-[#6C707A]">
          Sincronizando hora de Centroamérica (CR)...
        </p>
      </section>
    );
  }

  const sessions: EvaluatedControlSession[] = evaluateControlSessions(
    crNow,
    attendanceConfig
  );
  const activeAlert = sessions.find((s) => s.isAlertActive);

  if (variant === "compact") {
    return (
      <section className="rounded-2xl border border-[#EAE5DB] bg-white px-4 py-3 shadow-2xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF5EF] border border-[#F05A28]/25 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#F05A28]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#F05A28] animate-pulse" />
            SESIÓN DE CONTROL · CR
          </span>
          <span className="text-xs font-extrabold text-[#121316]">
            Horarios de Centroamérica
          </span>
          {activeAlert && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F05A28] px-2.5 py-0.5 text-[10px] font-extrabold text-white">
              <MaterialIcon name="notifications" size={12} filled />
              ¡Cerca de {activeAlert.title}! ({activeAlert.countdownText})
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {sessions.map((s) => {
            const isActive = s.isAlertActive;
            const isPassed = s.state === "passed";
            return (
              <div
                key={s.id}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs ${
                  isActive
                    ? "border-[#F05A28] bg-[#FFF8F4]"
                    : isPassed
                    ? "border-[#EAE5DB] bg-[#FAF7F2]/50 opacity-65"
                    : "border-[#EAE5DB] bg-[#FAF7F2]/80"
                }`}
              >
                <span
                  className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
                    isActive
                      ? "bg-[#F05A28] text-white"
                      : isPassed
                      ? "bg-neutral-200 text-neutral-600"
                      : "bg-emerald-100 text-emerald-700"
                  }`}
                >
                  {isActive ? "En breve" : isPassed ? "Finalizada" : "Activa"}
                </span>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-500">
                  {s.id === "morning" ? "Mañana" : "Tarde"}
                </span>
                <span className="font-extrabold text-[#121316]">
                  {s.displayTime}
                </span>
                <span className="text-[11px] font-semibold text-[#6C707A]">
                  · {s.countdownText}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-3xl border border-[#EAE5DB] bg-white p-5 sm:p-6 shadow-sm space-y-4 text-center">
      <div className="flex flex-col items-center gap-2 border-b border-[#F1ECE2] pb-4">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF5EF] border border-[#F05A28]/25 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#F05A28] animate-pulse" />
          SESIÓN DE CONTROL · CR
        </span>
        <h3 className="text-base font-black tracking-tight text-[#121316]">
          Horarios de Centroamérica
        </h3>
      </div>

      {activeAlert && (
        <div className="flex flex-col items-center gap-1 rounded-2xl border border-[#F05A28]/40 bg-[#FFF5EF] px-4 py-3 text-xs">
          <div className="inline-flex items-center gap-1.5 font-extrabold text-[#121316]">
            <MaterialIcon
              name="notifications"
              size={16}
              filled
              className="text-[#F05A28]"
            />
            <span>
              ¡Cerca de {activeAlert.title}! ({activeAlert.displayTime})
            </span>
          </div>
          <p className="text-[11px] font-bold text-[#F05A28]">
            {activeAlert.countdownText} · Hora Costa Rica
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {sessions.map((s) => {
          const isActive = s.isAlertActive;
          const isPassed = s.state === "passed";

          return (
            <div
              key={s.id}
              className={`flex flex-col items-center justify-between gap-2 rounded-2xl border p-3.5 text-center transition-all ${
                isActive
                  ? "border-[#F05A28] bg-[#FFF8F4] shadow-xs"
                  : isPassed
                  ? "border-[#EAE5DB] bg-[#FAF7F2]/40 opacity-65"
                  : "border-[#EAE5DB] bg-[#FAF7F2]/70 hover:border-[#F05A28]/40"
              }`}
            >
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                  isActive
                    ? "bg-[#F05A28] text-white"
                    : isPassed
                    ? "bg-neutral-200 text-neutral-600"
                    : "bg-emerald-100 text-emerald-700"
                }`}
              >
                {isActive ? "En breve" : isPassed ? "Finalizada" : "Activa"}
              </span>

              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-400">
                  {s.id === "morning" ? "Mañana" : "Tarde"}
                </p>
                <p className="mt-0.5 text-sm font-black text-[#121316]">
                  {s.displayTime}
                </p>
              </div>

              <p className="text-[11px] font-semibold text-[#6C707A]">
                {s.countdownText}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
