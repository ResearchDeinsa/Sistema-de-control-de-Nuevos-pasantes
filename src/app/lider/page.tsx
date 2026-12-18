"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import { useLiderSession } from "@/src/components/lider/LiderShell";
import {
  COSTA_RICA_TIMEZONE,
  getCostaRicaNow,
} from "@/src/lib/time/costaRicaTime";
import {
  AdminStateService,
  PasanteUser,
} from "@/src/services/adminStateService";

function isPasanteOnlineNow(p: PasanteUser, nowMs: number): boolean {
  if (!nowMs) return false;
  const latest = (p.sessionHistory || [])[0];
  if (latest?.isActive && nowMs - latest.lastActiveAt < 90000) {
    return true;
  }
  return (
    Boolean(p.lastSeenAt) &&
    p.lastConnection !== "Desconectado" &&
    nowMs - (p.lastSeenAt || 0) < 90000
  );
}

function wasConnectedTodayCR(p: PasanteUser, todayCR: string): boolean {
  if (!todayCR) return false;
  if ((p.sessionHistory || []).some((s) => s.date === todayCR)) return true;
  if (p.lastSeenAt) {
    return getCostaRicaNow(new Date(p.lastSeenAt)).dateStr === todayCR;
  }
  return false;
}

function formatRelativeLive(ts: number, nowMs: number): string {
  if (!ts || !nowMs) return "—";
  const diffSec = Math.max(1, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 60) return `Hace ${diffSec}s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `Hace ${diffHrs} h`;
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
    return `Hace ${Math.floor(diffHrs / 24)}d`;
  }
}

function formatLiveConnectionLabel(p: PasanteUser, nowMs: number): string {
  if (isPasanteOnlineNow(p, nowMs)) return "En línea ahora";
  const latestTs =
    p.lastSeenAt ||
    (p.sessionHistory || [])[0]?.exitedAt ||
    (p.sessionHistory || [])[0]?.lastActiveAt;
  if (latestTs && nowMs) {
    return formatRelativeLive(latestTs, nowMs);
  }
  return "Sin conexión";
}

export default function LiderOverviewPage() {
  const router = useRouter();
  const { leaderDept: contextLeaderDept, leaderRecord, isAllDepartments } = useLiderSession();
  const [pasantes, setPasantes] = useState<PasanteUser[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const leaderDept = contextLeaderDept || "Plaza Digital";
  const [deptFilter, setDeptFilter] = useState<string>("Todos");
  const [assignTargetDepts, setAssignTargetDepts] = useState<Record<string, string>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [showRejected, setShowRejected] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(0);

  useEffect(() => {
    const sync = () => {
      setPasantes(AdminStateService.getPasantes());
      setDepartments(
        AdminStateService.getDepartments().filter((d) => d !== "Sin asignar")
      );
      setNowMs(Date.now());
    };
    const initTimer = window.setTimeout(sync, 0);
    const liveTick = window.setInterval(() => setNowMs(Date.now()), 5000);
    const unsub = AdminStateService.subscribeLiveState(sync, 1500);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(liveTick);
      unsub();
    };
  }, []);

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

  const todayCR = useMemo(
    () => (nowMs ? getCostaRicaNow(new Date(nowMs)).dateStr : ""),
    [nowMs]
  );

  const onlineNow = useMemo(
    () => myDepartmentInterns.filter((p) => isPasanteOnlineNow(p, nowMs)),
    [myDepartmentInterns, nowMs]
  );
  const connectedToday = useMemo(
    () => myDepartmentInterns.filter((p) => wasConnectedTodayCR(p, todayCR)),
    [myDepartmentInterns, todayCR]
  );
  const inactiveInterns = useMemo(
    () => myDepartmentInterns.filter((p) => p.status === "bloqueado"),
    [myDepartmentInterns]
  );

  const liveFeedItems = useMemo(() => {
    const feed: Array<{
      id: string;
      pasanteId: string;
      pasanteName: string;
      department: string;
      action: string;
      route: string;
      timestamp: number;
    }> = [];
    for (const p of myDepartmentInterns) {
      for (const act of (p.activityHistory || []).slice(0, 4)) {
        feed.push({
          id: `${p.id}-${act.id}`,
          pasanteId: p.id,
          pasanteName: p.name,
          department: p.department,
          action: act.action,
          route: act.route,
          timestamp: act.timestamp,
        });
      }
    }
    return feed.sort((a, b) => b.timestamp - a.timestamp).slice(0, 12);
  }, [myDepartmentInterns]);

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
      <div className="leader-registered-inbox rounded-3xl border-2 border-orange-200 bg-gradient-to-br from-orange-50/90 to-amber-50/40 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F05A28] text-white shadow-sm">
              <MaterialIcon name="school" size={20} />
            </div>
            <div>
              <h2 className="leader-registered-inbox-title text-sm sm:text-base font-extrabold text-[#121316]">
                Personas registradas en la plataforma ({registeredCandidates.length})
              </h2>
              <p className="leader-registered-inbox-description text-xs text-[#7C361D]">
                Escoge si pertenecen a <strong>{leaderDept}</strong>. Si no son de tu departamento, márcalos como no asignados.
              </p>
            </div>
          </div>

          {rejectedCount > 0 && (
            <button
              type="button"
              onClick={() => setShowRejected(!showRejected)}
              className="leader-registered-inbox-action rounded-xl border border-orange-300 bg-white px-3 py-1.5 text-xs font-bold text-[#F05A28] hover:bg-orange-50 cursor-pointer self-start sm:self-auto"
            >
              {showRejected
                ? "Ocultar descartados"
                : `Ver descartados (${rejectedCount})`}
            </button>
          )}
        </div>

        {registeredCandidates.length === 0 ? (
          <div className="leader-registered-inbox-empty rounded-2xl border border-orange-200/70 bg-white/90 p-4 text-center text-xs text-neutral-500">
            No hay nuevos registros pendientes. Cuando un pasante se registre o inicie sesión, aparecerá aquí automáticamente.
          </div>
        ) : (
          <div className="space-y-2.5">
            {registeredCandidates.map((p) => {
              const wasRejected = (p.rejectedDepartments || []).includes(leaderDept);
              return (
                <div
                  key={p.id}
                  className="leader-registered-inbox-candidate flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-2xl border border-orange-200 bg-white p-3.5 shadow-2xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#18191E] text-xs font-black text-white">
                      {p.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="leader-registered-inbox-name text-xs sm:text-sm font-extrabold text-[#121316] truncate">
                          {p.name}
                        </p>
                        <span className="leader-registered-inbox-badge rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          {p.department === "Sin asignar"
                            ? "Nuevo registro"
                            : `En ${p.department}`}
                        </span>
                        {wasRejected && (
                          <span className="leader-registered-inbox-muted-badge rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-bold text-neutral-600">
                            No es de {leaderDept}
                          </span>
                        )}
                      </div>
                      <p className="leader-registered-inbox-metadata text-[11px] text-neutral-500 truncate">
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
                          "Plaza Digital"
                        }
                        onChange={(e) =>
                          setAssignTargetDepts((prev) => ({
                            ...prev,
                            [p.id]: e.target.value,
                          }))
                        }
                        className="leader-registered-inbox-select rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] px-3 py-2 text-xs font-bold text-[#121316] outline-none focus:border-[#F05A28]"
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

      {/* Tabla Seguimiento + Conexiones y Actividad en Vivo */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 flex flex-col rounded-3xl border border-[#EAE5DB] bg-white p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-[#121316]">
                Avance en vivo de {leaderDept}
              </h2>
              <p className="text-xs text-neutral-400">
                Sincronización automática cada segundo con el estado real de cada pasante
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

          <div className="overflow-x-auto max-h-[430px] overflow-y-auto pr-1">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 z-10 bg-[#FAF7F2] border-b border-[#EAE5DB] text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                <tr>
                  <th className="py-2.5 px-3">Pasante</th>
                  <th className="py-2.5 px-2">Módulo actual</th>
                  <th className="py-2.5 px-2">Avance</th>
                  <th className="py-2.5 px-2">Estado en vivo</th>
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
                    const isOnline = isPasanteOnlineNow(p, nowMs);
                    const liveLabel = formatLiveConnectionLabel(p, nowMs);
                    return (
                      <tr
                        key={p.id}
                        onClick={() => router.push(`/lider/historial?pasante=${p.id}`)}
                        className="hover:bg-[#FAF7F2]/80 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-xs font-black text-[#F05A28]">
                              {p.name.charAt(0).toUpperCase()}
                              {isOnline && (
                                <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500 animate-pulse" />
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
                            {p.onboardingWeekConfirmed
                              ? " · Semana Delphos OK"
                              : p.modulesCompleted >= 8
                              ? " · Falta confirmar semana"
                              : ""}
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
                            <span
                              className={`text-[10px] font-semibold ${
                                isOnline ? "text-emerald-600" : "text-neutral-400"
                              }`}
                            >
                              {liveLabel}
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
                              onClick={() => {
                                const nextConfirmed = !p.onboardingWeekConfirmed;
                                AdminStateService.confirmPasanteOnboardingWeek(
                                  p.id,
                                  nextConfirmed,
                                  leaderRecord?.name || leaderDept
                                );
                                notify(
                                  nextConfirmed
                                    ? `Semana de Delphos confirmada para ${p.name}. Si ya completó 8/8, se ocultará su inducción.`
                                    : `Confirmación de semana Delphos revertida para ${p.name}.`
                                );
                              }}
                              title={
                                p.onboardingWeekConfirmed
                                  ? "Semana Delphos confirmada (clic para revertir)"
                                  : "Confirmar que terminó su semana de Delphos"
                              }
                              className={`rounded-lg border px-2 py-1 text-[10px] font-bold transition-colors cursor-pointer ${
                                p.onboardingWeekConfirmed
                                  ? "border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                  : "border-[#EAE5DB] bg-white text-[#121316] hover:border-[#F05A28] hover:text-[#F05A28]"
                              }`}
                            >
                              {p.onboardingWeekConfirmed ? "Delphos OK" : "Confirmar Delphos"}
                            </button>
                            <Link
                              href={`/lider/historial?pasante=${p.id}`}
                              title="Ver historial completo en la sección Historial"
                              className="rounded-lg border border-[#EAE5DB] bg-[#FAF7F2] px-2 py-1 text-[10px] font-bold text-[#121316] hover:border-[#F05A28] hover:text-[#F05A28]"
                            >
                              Historial
                            </Link>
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

        {/* Conexiones en vivo + Actividad reciente en tiempo real */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="rounded-3xl bg-[#121316] text-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-orange-400">
                CONEXIONES EN VIVO
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                Tiempo real
              </span>
            </div>
            <h3 className="text-base font-black text-white mt-0.5 mb-3">
              {leaderDept}
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 mb-1.5">
                  EN LÍNEA AHORA · {onlineNow.length}
                </p>
                <div className="space-y-1.5 max-h-[115px] overflow-y-auto pl-2.5 border-l border-emerald-500/30 pr-1">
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
                <p className="text-[10px] font-bold uppercase tracking-wider text-red-400 mb-1.5">
                  BLOQUEADOS · {inactiveInterns.length}
                </p>
                <div className="space-y-1.5 pl-2.5 border-l border-red-500/30">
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

          {/* Actividad reciente en vivo */}
          <div className="flex-1 flex flex-col rounded-3xl border border-[#EAE5DB] bg-white p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-[#F1ECE2] pb-2.5">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#F05A28]">
                  ACTIVIDAD EN VIVO
                </span>
                <h3 className="text-sm font-black text-[#121316]">
                  Últimos movimientos reales
                </h3>
              </div>
              <Link
                href="/lider/historial"
                className="text-[11px] font-bold text-[#F05A28] hover:underline"
              >
                Ver todo →
              </Link>
            </div>

            {liveFeedItems.length === 0 ? (
              <p className="py-6 text-center text-xs text-neutral-400">
                Cuando tus pasantes entren o naveguen, sus movimientos aparecerán aquí en vivo.
              </p>
            ) : (
              <div className="space-y-2 max-h-[210px] overflow-y-auto pr-1">
                {liveFeedItems.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() =>
                      router.push(`/lider/historial?pasante=${ev.pasanteId}`)
                    }
                    className="w-full text-left rounded-xl border border-[#EAE5DB] bg-[#FAF7F2]/70 px-3 py-2 text-xs hover:border-[#F05A28] transition-colors cursor-pointer space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#121316] truncate">
                        {ev.pasanteName}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] font-bold text-[#F05A28]">
                        {formatRelativeLive(ev.timestamp, nowMs)}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#4B5563] truncate">
                      {ev.action} · <span className="font-mono text-[10px]">{ev.route}</span>
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Acceso directo a la nueva sección dedicada Historial */}
      <section className="rounded-3xl border border-[#EAE5DB] bg-white p-5 sm:p-6 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#F05A28]">
            NUEVA SECCIÓN COMPARTIDA PARA TODOS LOS LÍDERES
          </span>
          <h2 className="text-base sm:text-lg font-extrabold text-[#121316]">
            Historial completo de página, Zoom y suma semanal
          </h2>
          <p className="text-xs text-[#6C707A]">
            La bitácora completa de todos los pasantes, las entradas/salidas en Zoom y el consolidado semanal ahora viven en la sección Historial.
          </p>
        </div>
        <Link
          href="/lider/historial"
          className="inline-flex items-center gap-2 rounded-2xl bg-[#121316] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#F05A28] transition-colors"
        >
          <MaterialIcon name="history" size={16} />
          <span>Abrir Historial completo</span>
        </Link>
      </section>
    </div>
  );
}
