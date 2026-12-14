"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import { useLiderSession } from "@/src/components/lider/LiderShell";
import { COSTA_RICA_TIMEZONE } from "@/src/lib/time/costaRicaTime";
import {
  AdminStateService,
  PasanteUser,
} from "@/src/services/adminStateService";

function formatTimeCR(ms?: number): string {
  if (!ms) return "—";
  try {
    return (
      new Intl.DateTimeFormat("es-CR", {
        timeZone: COSTA_RICA_TIMEZONE,
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      }).format(new Date(ms)) + " CR"
    );
  } catch {
    return "—";
  }
}

function formatDateShortCR(ms?: number): string {
  if (!ms) return "—";
  try {
    return new Intl.DateTimeFormat("es-CR", {
      timeZone: COSTA_RICA_TIMEZONE,
      day: "2-digit",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(ms));
  } catch {
    return "—";
  }
}

function formatDurationMinutes(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  if (safe < 1) return "< 1 min";
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hrs === 0) return `${mins} min`;
  if (mins === 0) return `${hrs} h`;
  return `${hrs} h ${mins} min`;
}

function summarizePasanteTime(p: PasanteUser, nowMs: number) {
  const sessions = p.sessionHistory || [];
  const activities = p.activityHistory || [];
  const latestSession = sessions[0];
  const isHeartbeatFresh =
    Boolean(latestSession?.isActive) &&
    nowMs - (latestSession?.lastActiveAt || 0) < 90000;

  let totalMinutes = 0;
  for (const s of sessions) {
    if (s.exitedAt) {
      totalMinutes += Math.max(1, Math.round((s.exitedAt - s.enteredAt) / 60000));
    } else if (s.isActive && nowMs - s.lastActiveAt < 90000) {
      totalMinutes += Math.max(1, Math.round((Math.max(nowMs, s.lastActiveAt) - s.enteredAt) / 60000));
    } else {
      totalMinutes += Math.max(1, s.durationMinutes || Math.round((s.lastActiveAt - s.enteredAt) / 60000));
    }
  }

  return {
    sessions,
    activities,
    latestSession,
    isHeartbeatFresh,
    totalMinutes,
    latestAction: activities[0]?.action || p.lastActivity,
  };
}

export default function LiderOverviewPage() {
  const { leaderDept: contextLeaderDept, isAllDepartments } = useLiderSession();
  const [pasantes, setPasantes] = useState<PasanteUser[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const leaderDept = contextLeaderDept || "Ingeniería - R&D";
  const [deptFilter, setDeptFilter] = useState<string>("Todos");
  const [assignTargetDepts, setAssignTargetDepts] = useState<Record<string, string>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [showRejected, setShowRejected] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(0);

  useEffect(() => {
    const sync = () => {
      setPasantes(AdminStateService.getPasantes());
      setDepartments(
        AdminStateService.getDepartments().filter((d) => d !== "Sin asignar")
      );
      setNowMs(Date.now());
    };
    const initTimer = window.setTimeout(sync, 0);
    const tickTimer = window.setInterval(() => setNowMs(Date.now()), 15000);
    const unsub = AdminStateService.subscribeLiveState(sync, 1800);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(tickTimer);
      unsub();
    };
  }, []);

  useEffect(() => {
    if (!selectedHistoryId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedHistoryId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedHistoryId]);

  function notify(msg: string) {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  }

  // Todos los pasantes aceptados en el departamento del supervisor (o en todos si es Supervisor General)
  const myDepartmentInterns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return pasantes.filter((p) => {
      const inScope = isAllDepartments
        ? p.status !== "pendiente_departamento" &&
          p.department !== "Sin asignar" &&
          (deptFilter === "Todos" || p.department === deptFilter)
        : p.department === leaderDept;
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.project.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q);
      return inScope && matchesQuery;
    });
  }, [pasantes, isAllDepartments, deptFilter, leaderDept, searchQuery]);

  // Todos los pasantes pendientes o disponibles para asignar (nunca pasantes ya aceptados en otro departamento)
  const registeredCandidates = useMemo(() => {
    return pasantes.filter((p) => {
      const isUnassigned =
        p.status === "pendiente_departamento" || p.department === "Sin asignar";
      if (!isUnassigned) return false;
      if (isAllDepartments) return true;
      const isRejectedHere = (p.rejectedDepartments || []).includes(leaderDept);
      if (!showRejected && isRejectedHere) return false;
      return true;
    });
  }, [pasantes, isAllDepartments, leaderDept, showRejected]);

  const rejectedCount = useMemo(
    () =>
      isAllDepartments
        ? 0
        : pasantes.filter((p) => {
            const isUnassigned =
              p.status === "pendiente_departamento" || p.department === "Sin asignar";
            return (
              isUnassigned && (p.rejectedDepartments || []).includes(leaderDept)
            );
          }).length,
    [isAllDepartments, pasantes, leaderDept]
  );

  const onlineNow = myDepartmentInterns.filter(
    (p) => p.lastConnection === "En línea"
  );
  const connectedToday = myDepartmentInterns.filter((p) => p.connectedToday);
  const inactiveInterns = myDepartmentInterns.filter(
    (p) => p.lastActivity.includes("días") || p.status === "bloqueado"
  );

  const avgProgress = useMemo(() => {
    if (myDepartmentInterns.length === 0) return 0;
    const sum = myDepartmentInterns.reduce((acc, p) => acc + p.overallPercent, 0);
    return Math.round(sum / myDepartmentInterns.length);
  }, [myDepartmentInterns]);

  function handleAcceptToMyDept(p: PasanteUser) {
    const chosenDept = isAllDepartments
      ? assignTargetDepts[p.id] || departments[0] || "Ingeniería - R&D"
      : leaderDept;
    AdminStateService.acceptPasanteToDepartment(
      p.id,
      chosenDept,
      p.project === "Sin asignar" ? "Plataforma Onboarding" : p.project,
      p.email,
      isAllDepartments
    );
    notify(
      `${p.name} fue asignado(a) en "${chosenDept}". Sus módulos ya se desbloquearon en vivo.`
    );
  }

  function handleRejectFromMyDept(p: PasanteUser) {
    AdminStateService.rejectPasanteFromDepartment(p.id, leaderDept, p.email);
    notify(`${p.name} marcado como "No es de mi departamento".`);
  }

  return (
    <div className="space-y-6">
      {/* Banner Departamento asignado por Super Admin */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-orange-200 bg-[#FFF5EF] p-3.5 text-xs text-[#7C361D] shadow-2xs">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          </span>
          <span>
            {isAllDepartments ? (
              <>
                <strong>Supervisor General · Todos los departamentos</strong> · Tienes visibilidad y control completo sobre todos los departamentos de la plataforma.
              </>
            ) : (
              <>
                <strong>Departamento asignado por Super Admin: {leaderDept}</strong> · Todos los usuarios que se registren aparecen automáticamente para que decidas si pertenecen a tu departamento.
              </>
            )}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {isAllDepartments && (
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              aria-label="Filtrar por departamento"
              className="rounded-full border border-orange-200 bg-white px-3 py-1 text-[11px] font-bold text-[#121316] outline-none focus:border-[#F05A28]"
            >
              <option value="Todos">Todos los departamentos</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-orange-200 px-3 py-1 text-[10px] font-extrabold text-[#F05A28] shrink-0">
            EN VIVO · {pasantes.length} registrados
          </span>
        </div>
      </div>

      {notice && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-bold text-emerald-900 shadow-xs animate-in fade-in">
          <div className="flex items-center gap-2">
            <MaterialIcon name="check_circle" size={18} className="text-emerald-600 shrink-0" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
          >
            <MaterialIcon name="close" size={16} />
          </button>
        </div>
      )}

      {/* BANDEJA EN VIVO DE TODOS LOS REGISTRADOS EN LA PLATAFORMA */}
      <div className="rounded-3xl border-2 border-orange-200 bg-gradient-to-br from-orange-50/90 to-amber-50/40 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F05A28] text-white shadow-sm">
              <MaterialIcon name="school" size={20} />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-[#121316]">
                Personas registradas en la plataforma ({registeredCandidates.length})
              </h2>
              <p className="text-xs text-[#7C361D]">
                Escoge si pertenecen a <strong>{leaderDept}</strong>. Si no son de tu departamento, márcalos como no asignados.
              </p>
            </div>
          </div>

          {rejectedCount > 0 && (
            <button
              type="button"
              onClick={() => setShowRejected(!showRejected)}
              className="rounded-xl border border-orange-300 bg-white px-3 py-1.5 text-xs font-bold text-[#F05A28] hover:bg-orange-50 cursor-pointer self-start sm:self-auto"
            >
              {showRejected
                ? "Ocultar descartados"
                : `Ver descartados (${rejectedCount})`}
            </button>
          )}
        </div>

        {registeredCandidates.length === 0 ? (
          <div className="rounded-2xl border border-orange-200/70 bg-white/90 p-4 text-center text-xs text-neutral-500">
            No hay nuevos registros pendientes. Cuando un pasante se registre o inicie sesión, aparecerá aquí automáticamente.
          </div>
        ) : (
          <div className="space-y-2.5">
            {registeredCandidates.map((p) => {
              const wasRejected = (p.rejectedDepartments || []).includes(leaderDept);
              return (
                <div
                  key={p.id}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-2xl border border-orange-200 bg-white p-3.5 shadow-2xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#18191E] text-xs font-black text-white">
                      {p.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-xs sm:text-sm font-extrabold text-[#121316] truncate">
                          {p.name}
                        </p>
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          {p.department === "Sin asignar"
                            ? "Nuevo registro"
                            : `En ${p.department}`}
                        </span>
                        {wasRejected && (
                          <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-bold text-neutral-600">
                            No es de {leaderDept}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-neutral-500 truncate">
                        {p.email} · {p.lastConnection}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isAllDepartments && (
                      <select
                        value={
                          assignTargetDepts[p.id] ||
                          departments[0] ||
                          "Ingeniería - R&D"
                        }
                        onChange={(e) =>
                          setAssignTargetDepts((prev) => ({
                            ...prev,
                            [p.id]: e.target.value,
                          }))
                        }
                        className="rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] px-3 py-2 text-xs font-bold text-[#121316] outline-none focus:border-[#F05A28]"
                      >
                        {departments.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      type="button"
                      onClick={() => handleAcceptToMyDept(p)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition-colors cursor-pointer"
                    >
                      <MaterialIcon name="check" size={14} />
                      <span>
                        {isAllDepartments
                          ? "Asignar departamento"
                          : "Es de mi departamento"}
                      </span>
                    </button>

                    {!isAllDepartments && !wasRejected && (
                      <button
                        type="button"
                        onClick={() => handleRejectFromMyDept(p)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-neutral-50 px-3.5 py-2 text-xs font-bold text-neutral-700 hover:bg-neutral-100 transition-colors cursor-pointer"
                      >
                        <MaterialIcon name="close" size={14} />
                        <span>No es de mi departamento</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Encabezado Seguimiento */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
            MI DEPARTAMENTO · {leaderDept}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#121316] tracking-tight">
            Seguimiento en vivo de pasantes
          </h1>
          <p className="mt-1 text-xs text-[#6C707A]">
            Visualiza en tiempo real el progreso, módulo actual, conexiones y estado de los pasantes de tu departamento.
          </p>
        </div>

        <div className="relative w-full md:w-64">
          <MaterialIcon
            name="search"
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar en mi departamento..."
            className="w-full rounded-full border border-[#EAE5DB] bg-white py-2 pl-9 pr-3 text-xs text-[#121316] outline-none focus:border-[#F05A28]"
          />
        </div>
      </div>

      {/* 4 Cards de Métricas EN VIVO */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl border border-[#EAE5DB] bg-white p-5 shadow-2xs">
          <p className="text-xs font-bold text-neutral-500">Pasantes en mi departamento</p>
          <p className="mt-2 text-4xl font-black text-[#121316]">
            {myDepartmentInterns.length}
          </p>
          <p className="mt-1 text-xs font-semibold text-neutral-500">{leaderDept}</p>
        </div>

        <div className="rounded-3xl border border-[#EAE5DB] bg-white p-5 shadow-2xs">
          <p className="text-xs font-bold text-neutral-500">Conectados hoy</p>
          <p className="mt-2 text-4xl font-black text-[#121316]">
            {connectedToday.length} / {myDepartmentInterns.length}
          </p>
          <p className="mt-1 text-xs font-semibold text-emerald-600">
            {onlineNow.length} en línea ahora
          </p>
        </div>

        <div className="rounded-3xl border border-[#EAE5DB] bg-white p-5 shadow-2xs">
          <p className="text-xs font-bold text-neutral-500">Avance promedio</p>
          <p className="mt-2 text-4xl font-black text-[#121316]">{avgProgress}%</p>
          <p className="mt-1 text-xs font-semibold text-neutral-500">
            progreso real en vivo
          </p>
        </div>

        <div className="rounded-3xl bg-[#F05A28] p-5 text-white shadow-md shadow-[#F05A28]/25">
          <p className="text-xs font-bold text-white/90">Nuevos por revisar</p>
          <p className="mt-2 text-4xl font-black text-white">
            {registeredCandidates.length}
          </p>
          <p className="mt-1 text-xs text-white/90">
            {inactiveInterns.length} alertas en departamento
          </p>
        </div>
      </div>

      {/* Tabla Seguimiento + Conexiones */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-3xl border border-[#EAE5DB] bg-white p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-[#121316]">
                Avance en vivo de {leaderDept}
              </h2>
              <p className="text-xs text-neutral-400">
                Se actualiza automáticamente cuando tus pasantes completan lecciones, videos o módulos
              </p>
            </div>
            <Link
              href="/lider/chat"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#F05A28] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-[#E04D1B] transition-colors"
            >
              <MaterialIcon name="mail" size={14} />
              <span>Chat en vivo</span>
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF7F2] border-b border-[#EAE5DB] text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                <tr>
                  <th className="py-2.5 px-3">Pasante</th>
                  <th className="py-2.5 px-2">Módulo actual</th>
                  <th className="py-2.5 px-2">Avance</th>
                  <th className="py-2.5 px-2">Estado</th>
                  <th className="py-2.5 px-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE5DB]">
                {myDepartmentInterns.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-neutral-400">
                      Aún no has aceptado pasantes en {leaderDept}. Selecciona arriba quién es de tu departamento.
                    </td>
                  </tr>
                ) : (
                  myDepartmentInterns.map((p) => {
                    const isOnline = p.lastConnection === "En línea";
                    return (
                      <tr
                        key={p.id}
                        onClick={() => setSelectedHistoryId(p.id)}
                        className="hover:bg-[#FAF7F2]/80 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-xs font-black text-[#F05A28]">
                              {p.name.charAt(0).toUpperCase()}
                              {isOnline && (
                                <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-[#121316] truncate hover:text-[#F05A28]">
                                {p.name}
                              </p>
                              <p className="text-[10px] text-neutral-400 truncate">
                                {p.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-2">
                          <p className="font-semibold text-neutral-700">
                            {p.currentModuleTitle}
                          </p>
                          <p className="text-[10px] text-neutral-400">
                            {p.modulesCompleted}/{p.totalModules} módulos
                          </p>
                        </td>

                        <td className="py-3 px-2">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-14 overflow-hidden rounded-full bg-[#EBE6DC]">
                              <div
                                className="h-full rounded-full bg-[#F05A28] transition-all duration-300"
                                style={{ width: `${p.overallPercent}%` }}
                              />
                            </div>
                            <span className="font-bold text-neutral-700 text-[10px]">
                              {p.overallPercent}%
                            </span>
                          </div>
                        </td>

                        <td className="py-3 px-2">
                          <div className="flex flex-col items-start gap-1">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                p.status === "activo"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-red-100 text-red-700"
                              }`}
                            >
                              {p.status === "activo" ? "Activo" : "Bloqueado"}
                            </span>
                            <span className="text-[10px] text-neutral-400">
                              {p.lastConnection}
                            </span>
                          </div>
                        </td>

                        <td
                          className="py-3 px-3 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setSelectedHistoryId(p.id)}
                              title="Ver historial de entradas, salidas y actividad"
                              className="rounded-lg border border-[#EAE5DB] bg-[#FAF7F2] px-2 py-1 text-[10px] font-bold text-[#121316] hover:border-[#F05A28] hover:text-[#F05A28] cursor-pointer"
                            >
                              Historial
                            </button>
                            <Link
                              href={`/lider/chat?pasanteId=${p.id}`}
                              title="Chat en vivo"
                              className="rounded-lg border border-[#EAE5DB] bg-white p-1.5 text-neutral-600 hover:border-[#F05A28] hover:text-[#F05A28]"
                            >
                              <MaterialIcon name="mail" size={14} />
                            </Link>
                            <button
                              type="button"
                              onClick={() => {
                                AdminStateService.toggleBlockPasante(p.id);
                                notify(`Estado de ${p.name} actualizado.`);
                              }}
                              title={
                                p.status === "bloqueado"
                                  ? "Desbloquear pasante"
                                  : "Bloquear pasante"
                              }
                              className="rounded-lg border border-[#EAE5DB] bg-white p-1.5 text-neutral-600 hover:border-amber-500 hover:text-amber-600 cursor-pointer"
                            >
                              <MaterialIcon
                                name={p.status === "bloqueado" ? "lock_open" : "lock"}
                                size={14}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRejectFromMyDept(p)}
                              title="Quitar de mi departamento"
                              className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-600 hover:bg-red-100 cursor-pointer"
                            >
                              <MaterialIcon name="close" size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Conexiones en vivo */}
        <div className="lg:col-span-4">
          <div className="rounded-3xl bg-[#121316] text-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-orange-400">
                CONEXIONES EN VIVO
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                Tiempo real
              </span>
            </div>
            <h3 className="text-base font-black text-white mt-0.5 mb-4">
              {leaderDept}
            </h3>

            <div className="space-y-4 text-xs">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 mb-2">
                  EN LÍNEA AHORA · {onlineNow.length}
                </p>
                <div className="space-y-2 pl-2.5 border-l border-emerald-500/30">
                  {onlineNow.length === 0 ? (
                    <p className="text-neutral-500">Sin pasantes en línea</p>
                  ) : (
                    onlineNow.map((p) => (
                      <div key={p.id} className="flex items-center justify-between gap-2">
                        <span className="text-white font-medium truncate">
                          • {p.name} ({p.overallPercent}%)
                        </span>
                        <Link
                          href={`/lider/chat?pasanteId=${p.id}`}
                          className="text-[10px] font-bold text-orange-400 hover:underline shrink-0"
                        >
                          Chat
                        </Link>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-red-400 mb-2">
                  BLOQUEADOS / INACTIVOS · {inactiveInterns.length}
                </p>
                <div className="space-y-2 pl-2.5 border-l border-red-500/30">
                  {inactiveInterns.length === 0 ? (
                    <p className="text-neutral-500">Todos activos</p>
                  ) : (
                    inactiveInterns.map((p) => (
                      <div key={p.id} className="flex items-center justify-between gap-2">
                        <span className="text-red-300 font-medium truncate">
                          • {p.name}
                        </span>
                        <Link
                          href={`/lider/chat?pasanteId=${p.id}`}
                          className="text-[10px] font-bold text-orange-400 hover:underline shrink-0"
                        >
                          Escribir
                        </Link>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Nueva Card: Registro de entradas, salidas, tiempo conectado y actividad por pasante */}
      <section className="rounded-3xl border border-[#EAE5DB] bg-white p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1ECE2] pb-4">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#F05A28]">
              BITÁCORA EN TIEMPO REAL ·{" "}
              {isAllDepartments
                ? deptFilter === "Todos"
                  ? "TODOS LOS DEPARTAMENTOS"
                  : deptFilter.toUpperCase()
                : leaderDept.toUpperCase()}
            </span>
            <h2 className="mt-0.5 text-base sm:text-lg font-extrabold text-[#121316]">
              Registro de entradas, salidas y actividad por pasante
            </h2>
            <p className="text-xs text-[#6C707A]">
              Haz clic sobre cualquier pasante para abrir su historial completo con hora de entrada, salida, tiempo en la página y acciones realizadas.
            </p>
          </div>
          <span className="rounded-full border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-1 text-xs font-bold text-[#121316]">
            {myDepartmentInterns.length}{" "}
            {myDepartmentInterns.length === 1 ? "pasante" : "pasantes"}
          </span>
        </div>

        {myDepartmentInterns.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#E5DFD5] bg-[#FAF7F2]/60 p-6 text-center text-xs text-neutral-500">
            No hay pasantes asignados en este departamento todavía.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#EAE5DB] bg-[#FAF7F2] text-[10px] font-extrabold uppercase tracking-wider text-neutral-500">
                <tr>
                  <th className="py-3 px-3">Pasante</th>
                  <th className="py-3 px-3">Entrada</th>
                  <th className="py-3 px-3">Salida</th>
                  <th className="py-3 px-3">Tiempo en página</th>
                  <th className="py-3 px-3">Última acción</th>
                  <th className="py-3 px-3 text-right">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1ECE2]">
                {myDepartmentInterns.map((p) => {
                  const summary = summarizePasanteTime(p, nowMs);
                  const latest = summary.latestSession;
                  const exitLabel = !latest
                    ? "Sin registro"
                    : summary.isHeartbeatFresh
                    ? "En línea ahora"
                    : formatTimeCR(latest.exitedAt || latest.lastActiveAt);

                  return (
                    <tr
                      key={p.id}
                      onClick={() => setSelectedHistoryId(p.id)}
                      className="cursor-pointer transition-colors hover:bg-[#FAF7F2]"
                    >
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] text-xs font-black text-[#121316]">
                            {p.name.slice(0, 2).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-[#121316] truncate">
                              {p.name}
                            </p>
                            <p className="text-[10px] text-neutral-500 truncate">
                              {p.department}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 font-mono font-bold text-[#121316] whitespace-nowrap">
                        {latest ? formatTimeCR(latest.enteredAt) : "—"}
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {summary.isHeartbeatFresh ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            En línea ahora
                          </span>
                        ) : (
                          <span className="font-mono font-semibold text-neutral-600">
                            {exitLabel}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-extrabold text-[#121316]">
                            {summary.sessions.length > 0
                              ? formatDurationMinutes(summary.totalMinutes)
                              : "0 min"}
                          </span>
                          <span className="rounded-full bg-[#FAF7F2] border border-[#EAE5DB] px-2 py-0.5 text-[10px] font-bold text-neutral-500">
                            {summary.sessions.length}{" "}
                            {summary.sessions.length === 1 ? "sesión" : "sesiones"}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 max-w-[260px]">
                        <p className="truncate font-semibold text-[#374151]">
                          {summary.latestAction || "Sin actividad"}
                        </p>
                        {summary.activities[0]?.detail && (
                          <p className="truncate text-[10px] text-neutral-500">
                            {summary.activities[0].detail}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedHistoryId(p.id);
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#EAE5DB] bg-white px-3 py-1.5 text-[11px] font-bold text-[#121316] hover:border-[#F05A28] hover:text-[#F05A28] cursor-pointer"
                        >
                          <MaterialIcon name="schedule" size={13} />
                          <span>Ver historial</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Modal de historial completo al hacer clic sobre un pasante */}
      {(() => {
        const selectedIntern = selectedHistoryId
          ? pasantes.find((p) => p.id === selectedHistoryId) || null
          : null;
        if (!selectedIntern) return null;

        const summary = summarizePasanteTime(selectedIntern, nowMs);

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Historial de ${selectedIntern.name}`}
            onClick={() => setSelectedHistoryId(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-3xl border border-[#EAE5DB] bg-white shadow-2xl overflow-hidden"
            >
              {/* Header oscuro del modal */}
              <div className="flex flex-wrap items-center justify-between gap-4 bg-[#131418] px-6 py-5 text-white">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F05A28] text-sm font-black text-white">
                    {selectedIntern.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-base sm:text-lg font-extrabold text-white">
                        {selectedIntern.name}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                          summary.isHeartbeatFresh
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                            : "bg-white/10 text-neutral-300"
                        }`}
                      >
                        {summary.isHeartbeatFresh
                          ? "En línea ahora"
                          : "Desconectado"}
                      </span>
                    </div>
                    <p className="truncate text-xs text-neutral-400">
                      {selectedIntern.email} · {selectedIntern.department} · Avance{" "}
                      {selectedIntern.overallPercent}%
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedHistoryId(null)}
                  aria-label="Cerrar historial"
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-neutral-300 hover:bg-[#F05A28] hover:text-white transition-colors cursor-pointer"
                >
                  <MaterialIcon name="close" size={18} />
                </button>
              </div>

              {/* Resumen rápido */}
              <div className="grid grid-cols-3 gap-3 border-b border-[#EAE5DB] bg-[#FAF7F2] px-6 py-4 text-center">
                <div className="rounded-2xl border border-[#EAE5DB] bg-white p-3">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-500">
                    Tiempo total en página
                  </p>
                  <p className="mt-1 font-mono text-lg font-black text-[#121316]">
                    {formatDurationMinutes(summary.totalMinutes)}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#EAE5DB] bg-white p-3">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-500">
                    Sesiones registradas
                  </p>
                  <p className="mt-1 font-mono text-lg font-black text-[#121316]">
                    {summary.sessions.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#EAE5DB] bg-white p-3">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-500">
                    Acciones registradas
                  </p>
                  <p className="mt-1 font-mono text-lg font-black text-[#F05A28]">
                    {summary.activities.length}
                  </p>
                </div>
              </div>

              {/* Dos columnas: Entradas/Salidas + Cronología de acciones */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-6 overflow-y-auto">
                {/* Columna 1: Sesiones */}
                <div className="space-y-3">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#6C707A]">
                    Entradas, salidas y duración ({summary.sessions.length})
                  </h4>
                  {summary.sessions.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#E5DFD5] bg-[#FAF7F2]/60 p-6 text-center text-xs text-neutral-500">
                      Este pasante aún no registra sesiones desde que se activó la bitácora.
                    </div>
                  ) : (
                    <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                      {summary.sessions.map((s) => {
                        const liveActive =
                          s.isActive && nowMs - s.lastActiveAt < 90000;
                        const effectiveEnd =
                          s.exitedAt ||
                          (liveActive ? Math.max(nowMs, s.lastActiveAt) : s.lastActiveAt);
                        const mins = Math.max(
                          1,
                          Math.round((effectiveEnd - s.enteredAt) / 60000)
                        );
                        return (
                          <div
                            key={s.id}
                            className="rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2]/70 p-3.5 text-xs space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-[#121316]">
                                {s.date}
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                                  liveActive
                                    ? "bg-emerald-100 text-emerald-700"
                                    : "bg-white border border-[#EAE5DB] text-neutral-600"
                                }`}
                              >
                                {liveActive
                                  ? `En curso · ${formatDurationMinutes(mins)}`
                                  : `Duración: ${formatDurationMinutes(mins)}`}
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-2 text-[11px]">
                              <div className="rounded-xl bg-white border border-[#EAE5DB] px-2.5 py-1.5">
                                <span className="text-neutral-400 block text-[10px]">
                                  Hora de entrada
                                </span>
                                <span className="font-mono font-bold text-[#121316]">
                                  {formatTimeCR(s.enteredAt)}
                                </span>
                              </div>
                              <div className="rounded-xl bg-white border border-[#EAE5DB] px-2.5 py-1.5">
                                <span className="text-neutral-400 block text-[10px]">
                                  Hora de salida
                                </span>
                                <span className="font-mono font-bold text-[#121316]">
                                  {liveActive
                                    ? "Activo ahora"
                                    : formatTimeCR(s.exitedAt || s.lastActiveAt)}
                                </span>
                              </div>
                            </div>

                            {s.lastRoute && (
                              <p className="text-[11px] text-neutral-500">
                                Última sección: <span className="font-mono">{s.lastRoute}</span>
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Columna 2: Cronología de qué hizo */}
                <div className="space-y-3">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#6C707A]">
                    Qué hizo en la plataforma ({summary.activities.length})
                  </h4>
                  {summary.activities.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#E5DFD5] bg-[#FAF7F2]/60 p-6 text-center text-xs text-neutral-500">
                      Sin actividades registradas todavía.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                      {summary.activities.map((act) => (
                        <div
                          key={act.id}
                          className="rounded-2xl border border-[#EAE5DB] bg-white p-3 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#121316]">
                              {act.action}
                            </span>
                            <span className="shrink-0 font-mono text-[10px] font-semibold text-[#6C707A]">
                              {formatDateShortCR(act.timestamp)}
                            </span>
                          </div>
                          {act.detail && (
                            <p className="text-[11px] text-[#4B5563]">
                              {act.detail}
                            </p>
                          )}
                          <p className="font-mono text-[10px] text-neutral-400">
                            {act.route}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
