"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import { COSTA_RICA_TIMEZONE, getCostaRicaNow } from "@/src/lib/time/costaRicaTime";
import {
  formatCrDateLabel,
  formatCrTime,
  formatMinutesReadable,
  groupZoomSegmentsByDay,
  normalizeNameKey,
  parseZoomParticipantsCsv,
  resolvePasanteMatch,
  STATIC_ZOOM_MEETING_ID,
  STATIC_ZOOM_MEETING_URL,
} from "@/src/lib/zoom/zoomHistory";
import {
  AdminStateService,
  type PasanteUser,
  type ZoomParticipantSegment,
  type ZoomSyncStatus,
} from "@/src/services/adminStateService";

type HistorialTab = "pagina" | "zoom" | "resumen";

// Bloqueo temporal para todo mundo (sin eliminar la lógica ni las rutas existentes)
const LOCK_ZOOM_AND_WEEKLY_COMING_SOON = true;

function LockedProximamentePanel({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <section className="rounded-3xl border border-dashed border-[#E5DFD5] bg-white px-6 py-14 text-center shadow-2xs space-y-4">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#121316] text-white shadow-sm">
        <MaterialIcon name="lock" size={26} />
      </div>
      <div className="space-y-1.5 max-w-xl mx-auto">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-[#F05A28]">
          PRÓXIMAMENTE
        </span>
        <h2 className="text-xl font-black text-[#121316]">{title}</h2>
        <p className="text-xs sm:text-sm text-[#6C707A]">{subtitle}</p>
      </div>
    </section>
  );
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

function summarizePasanteTime(p: PasanteUser, nowMs: number) {
  const sessions = p.sessionHistory || [];
  const activities = p.activityHistory || [];
  const latestSession = sessions[0];
  const isHeartbeatFresh =
    Boolean(latestSession?.isActive) &&
    nowMs > 0 &&
    nowMs - (latestSession?.lastActiveAt || 0) < 90000;

  let totalMinutes = 0;
  for (const s of sessions) {
    if (s.exitedAt) {
      totalMinutes += Math.max(
        1,
        Math.round((s.exitedAt - s.enteredAt) / 60000)
      );
    } else if (s.isActive && nowMs > 0 && nowMs - s.lastActiveAt < 90000) {
      totalMinutes += Math.max(
        1,
        Math.round((Math.max(nowMs, s.lastActiveAt) - s.enteredAt) / 60000)
      );
    } else {
      totalMinutes += Math.max(
        1,
        s.durationMinutes || Math.round((s.lastActiveAt - s.enteredAt) / 60000)
      );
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

function getMondayToFridayCurrentWeek(todayStr: string): {
  from: string;
  to: string;
} {
  const [y, m, d] = todayStr.split("-").map(Number);
  if (!y || !m || !d) return { from: todayStr, to: todayStr };
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const dow = dt.getUTCDay(); // 0=Dom..6=Sab
  const diffToMonday = dow === 0 ? -6 : 1 - dow;
  const mon = new Date(dt.getTime() + diffToMonday * 86400000);
  const fri = new Date(mon.getTime() + 4 * 86400000);
  return {
    from: mon.toISOString().slice(0, 10),
    to: fri.toISOString().slice(0, 10),
  };
}

function getDays1To5Range(todayStr: string): { from: string; to: string } {
  const prefix = todayStr.slice(0, 7);
  return { from: `${prefix}-01`, to: `${prefix}-05` };
}

function addDaysStr(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0) + delta * 86400000);
  return dt.toISOString().slice(0, 10);
}

interface CombinedPersonRow {
  rowKey: string;
  displayName: string;
  email?: string;
  department?: string;
  pasanteId?: string;
  zoomAliases: string[];
  zoomMinutes: number;
  platformMinutes: number;
  totalMinutes: number;
  zoomJoins: number;
  platformSessions: number;
  activeDays: number;
  dailyMap: Record<string, { zoomMin: number; webMin: number }>;
  isUnmatchedZoom: boolean;
}

export function HistorialWorkspace() {
  const searchParams = useSearchParams();
  const initialInternParam = searchParams.get("pasante");

  const [activeTab, setActiveTab] = useState<HistorialTab>("pagina");
  const [pasantes, setPasantes] = useState<PasanteUser[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [zoomSegments, setZoomSegments] = useState<ZoomParticipantSegment[]>([]);
  const [zoomStatus, setZoomStatus] = useState<ZoomSyncStatus | null>(null);
  const [zoomAliases, setZoomAliases] = useState<Record<string, string>>({});
  const [nowMs, setNowMs] = useState(0);

  // Filtros Subsección 1: Página
  const [pageSearch, setPageSearch] = useState("");
  const [pageDeptFilter, setPageDeptFilter] = useState("Todos");
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(
    initialInternParam
  );

  // Filtros y estado Subsección 2: Zoom
  const [zoomSearch, setZoomSearch] = useState("");
  const [zoomDayFilter, setZoomDayFilter] = useState("Todos");
  const [zoomSyncing, setZoomSyncing] = useState(false);
  const [zoomFeedback, setZoomFeedback] = useState<{
    type: "ok" | "info" | "warn";
    text: string;
  } | null>(null);
  const csvInputRef = useRef<HTMLInputElement | null>(null);

  // Filtros Subsección 3: Resumen semanal Zoom + Plataforma
  const [rangeFrom, setRangeFrom] = useState("");
  const [rangeTo, setRangeTo] = useState("");
  const [summarySearch, setSummarySearch] = useState("");
  const [summaryDeptFilter, setSummaryDeptFilter] = useState("Todos");
  const [expandedSummaryKey, setExpandedSummaryKey] = useState<string | null>(
    null
  );

  useEffect(() => {
    const sync = () => {
      setPasantes(AdminStateService.getPasantes());
      setDepartments(
        AdminStateService.getDepartments().filter((d) => d !== "Sin asignar")
      );
      setZoomSegments(AdminStateService.getZoomSegments());
      setZoomStatus(AdminStateService.getZoomSyncStatus());
      setZoomAliases(AdminStateService.getZoomPersonAliases());
      setNowMs(Date.now());
    };
    const todayStr = getCostaRicaNow().dateStr;
    const week = getMondayToFridayCurrentWeek(todayStr);
    const initTimer = window.setTimeout(() => {
      sync();
      setRangeFrom((prev) => prev || week.from);
      setRangeTo((prev) => prev || week.to);
    }, 0);
    const tickTimer = window.setInterval(() => setNowMs(Date.now()), 15000);
    const unsub = AdminStateService.subscribeLiveState(sync, 2000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(tickTimer);
      unsub();
    };
  }, []);

  // Subsección 1: Todos completamente todos los pasantes
  const filteredPagePasantes = useMemo(() => {
    const q = pageSearch.trim().toLowerCase();
    return [...pasantes]
      .filter((p) => {
        if (pageDeptFilter !== "Todos" && p.department !== pageDeptFilter) {
          return false;
        }
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.email.toLowerCase().includes(q) ||
          p.department.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const aOnline = summarizePasanteTime(a, nowMs).isHeartbeatFresh ? 1 : 0;
        const bOnline = summarizePasanteTime(b, nowMs).isHeartbeatFresh ? 1 : 0;
        if (bOnline !== aOnline) return bOnline - aOnline;
        return (b.lastSeenAt || 0) - (a.lastSeenAt || 0);
      });
  }, [pasantes, pageDeptFilter, pageSearch, nowMs]);

  const onlineNowCount = useMemo(
    () =>
      pasantes.filter((p) => summarizePasanteTime(p, nowMs).isHeartbeatFresh)
        .length,
    [pasantes, nowMs]
  );

  // Subsección 2: Zoom agrupado por día y persona
  const zoomDayGroups = useMemo(() => {
    const q = zoomSearch.trim().toLowerCase();
    const filteredSegments = q
      ? zoomSegments.filter(
          (s) =>
            s.participantName.toLowerCase().includes(q) ||
            (s.userEmail || "").toLowerCase().includes(q)
        )
      : zoomSegments;
    return groupZoomSegmentsByDay(filteredSegments);
  }, [zoomSegments, zoomSearch]);

  const visibleZoomDays = useMemo(() => {
    if (zoomDayFilter === "Todos") return zoomDayGroups;
    return zoomDayGroups.filter((g) => g.date === zoomDayFilter);
  }, [zoomDayGroups, zoomDayFilter]);

  const availableZoomDates = useMemo(
    () => Array.from(new Set(zoomSegments.map((s) => s.date))).sort((a, b) => b.localeCompare(a)),
    [zoomSegments]
  );

  // Subsección 3: Consolidado semanal / rango (Zoom + Plataforma)
  const combinedSummaryRows = useMemo<CombinedPersonRow[]>(() => {
    const from = rangeFrom || "0000-01-01";
    const to = rangeTo || "9999-12-31";
    const map = new Map<string, CombinedPersonRow>();

    const ensurePasanteRow = (p: PasanteUser): CombinedPersonRow => {
      const key = `email:${p.email.toLowerCase()}`;
      const existing = map.get(key);
      if (existing) return existing;
      const created: CombinedPersonRow = {
        rowKey: key,
        displayName: p.name,
        email: p.email,
        department: p.department,
        pasanteId: p.id,
        zoomAliases: [],
        zoomMinutes: 0,
        platformMinutes: 0,
        totalMinutes: 0,
        zoomJoins: 0,
        platformSessions: 0,
        activeDays: 0,
        dailyMap: {},
        isUnmatchedZoom: false,
      };
      map.set(key, created);
      return created;
    };

    // 1. Sumar tiempo en plataforma en el rango
    for (const p of pasantes) {
      const row = ensurePasanteRow(p);
      for (const s of p.sessionHistory || []) {
        if (s.date < from || s.date > to) continue;
        let mins = 0;
        if (s.exitedAt) {
          mins = Math.max(1, Math.round((s.exitedAt - s.enteredAt) / 60000));
        } else if (s.isActive && nowMs > 0 && nowMs - s.lastActiveAt < 90000) {
          mins = Math.max(
            1,
            Math.round((Math.max(nowMs, s.lastActiveAt) - s.enteredAt) / 60000)
          );
        } else {
          mins = Math.max(
            1,
            s.durationMinutes ||
              Math.round((s.lastActiveAt - s.enteredAt) / 60000)
          );
        }
        row.platformMinutes += mins;
        row.platformSessions += 1;
        if (!row.dailyMap[s.date]) {
          row.dailyMap[s.date] = { zoomMin: 0, webMin: 0 };
        }
        row.dailyMap[s.date].webMin += mins;
      }
    }

    // 2. Sumar tiempo en Zoom en el rango (matcheando por correo/alias/nombre o conservando fila Zoom)
    for (const seg of zoomSegments) {
      if (seg.date < from || seg.date > to) continue;
      const matched = resolvePasanteMatch(
        seg.participantName,
        seg.userEmail,
        pasantes,
        zoomAliases
      );

      let targetRow: CombinedPersonRow;
      if (matched) {
        targetRow = ensurePasanteRow(matched);
      } else {
        const zEmail = (seg.userEmail || "").trim().toLowerCase();
        const zNameKey = normalizeNameKey(seg.participantName) || "anonimo";
        const zKey = zEmail
          ? `zoom-email:${zEmail}`
          : `zoom-name:${zNameKey}`;
        const existing = map.get(zKey);
        if (existing) {
          targetRow = existing;
        } else {
          targetRow = {
            rowKey: zKey,
            displayName: seg.participantName || "Anónimo",
            email: seg.userEmail,
            department: "Solo registro en Zoom",
            zoomAliases: [],
            zoomMinutes: 0,
            platformMinutes: 0,
            totalMinutes: 0,
            zoomJoins: 0,
            platformSessions: 0,
            activeDays: 0,
            dailyMap: {},
            isUnmatchedZoom: true,
          };
          map.set(zKey, targetRow);
        }
      }

      if (
        seg.participantName &&
        !targetRow.zoomAliases.includes(seg.participantName)
      ) {
        targetRow.zoomAliases.push(seg.participantName);
      }
      targetRow.zoomMinutes += seg.durationMinutes;
      targetRow.zoomJoins += 1;
      if (!targetRow.dailyMap[seg.date]) {
        targetRow.dailyMap[seg.date] = { zoomMin: 0, webMin: 0 };
      }
      targetRow.dailyMap[seg.date].zoomMin += seg.durationMinutes;
    }

    const q = summarySearch.trim().toLowerCase();
    const list = Array.from(map.values())
      .map((r) => ({
        ...r,
        totalMinutes: r.zoomMinutes + r.platformMinutes,
        activeDays: Object.keys(r.dailyMap).length,
      }))
      .filter((r) => {
        if (summaryDeptFilter !== "Todos" && r.department !== summaryDeptFilter) {
          return false;
        }
        if (!q) return true;
        return (
          r.displayName.toLowerCase().includes(q) ||
          (r.email || "").toLowerCase().includes(q) ||
          (r.department || "").toLowerCase().includes(q) ||
          r.zoomAliases.some((a) => a.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (b.totalMinutes !== a.totalMinutes) {
          return b.totalMinutes - a.totalMinutes;
        }
        return a.displayName.localeCompare(b.displayName);
      });

    return list;
  }, [
    pasantes,
    zoomSegments,
    zoomAliases,
    rangeFrom,
    rangeTo,
    nowMs,
    summarySearch,
    summaryDeptFilter,
  ]);

  const summaryTotals = useMemo(() => {
    let totalZoomMin = 0;
    let totalWebMin = 0;
    let activePeople = 0;
    for (const r of combinedSummaryRows) {
      totalZoomMin += r.zoomMinutes;
      totalWebMin += r.platformMinutes;
      if (r.totalMinutes > 0) activePeople += 1;
    }
    return {
      totalZoomMin,
      totalWebMin,
      totalCombinedMin: totalZoomMin + totalWebMin,
      activePeople,
    };
  }, [combinedSummaryRows]);

  async function handleSyncZoomApi() {
    setZoomSyncing(true);
    setZoomFeedback(null);
    try {
      const res = await fetch("/api/zoom/history", { method: "POST" });
      const data = (await res.json()) as {
        ok?: boolean;
        configured?: boolean;
        requiresPaidApiPlan?: boolean;
        error?: string | null;
        segments?: ZoomParticipantSegment[];
        syncStatus?: ZoomSyncStatus;
      };

      if (Array.isArray(data.segments) && data.segments.length > 0) {
        AdminStateService.upsertZoomSegments(data.segments, "zoom_api");
        setZoomSegments(AdminStateService.getZoomSegments());
      }
      if (data.syncStatus) {
        setZoomStatus(data.syncStatus);
      }

      if (data.ok) {
        setZoomFeedback({
          type: "ok",
          text: `Sincronización completada con Zoom (${data.segments?.length || 0} registros cargados).`,
        });
      } else {
        setZoomFeedback({
          type: data.configured ? "warn" : "info",
          text:
            data.error ||
            "Aún faltan las credenciales de Zoom en .env.local o puedes importar gratis el archivo CSV de Zoom.",
        });
      }
    } catch {
      setZoomFeedback({
        type: "warn",
        text: "No se pudo contactar /api/zoom/history en este momento.",
      });
    } finally {
      setZoomSyncing(false);
    }
  }

  async function handleImportZoomCsv(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseZoomParticipantsCsv(text, STATIC_ZOOM_MEETING_ID);
      if (parsed.length === 0) {
        setZoomFeedback({
          type: "warn",
          text: "No se encontraron columnas válidas de participantes Zoom en ese CSV. Descárgalo desde Zoom Web -> Reportes -> Uso (con datos de reunión y nombres).",
        });
      } else {
        AdminStateService.upsertZoomSegments(parsed);
        setZoomSegments(AdminStateService.getZoomSegments());
        setZoomFeedback({
          type: "ok",
          text: `Se importaron ${parsed.length} registros de asistencia desde "${file.name}" en tiempo real para todos los líderes.`,
        });
      }
    } finally {
      e.target.value = "";
    }
  }

  const todayCR = useMemo(
    () => getCostaRicaNow(nowMs ? new Date(nowMs) : new Date()).dateStr,
    [nowMs]
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Encabezado principal */}
      <header className="rounded-3xl border border-[#EAE5DB] bg-white p-6 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
              <MaterialIcon name="history" size={14} />
              CONTROL GENERAL · TODOS LOS DEPARTAMENTOS Y REUNIÓN ZOOM
            </span>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#121316]">
              Historial de Plataforma, Zoom y Tiempo Semanal
            </h1>
            <p className="text-sm text-[#6C707A] max-w-3xl">
              Visualiza a todos los pasantes de la plataforma, los ingresos/salidas diarios en la reunión estática de Zoom y la suma consolidada por persona para identificar fácilmente nombres repetidos.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-1.5 text-xs font-bold text-[#121316]">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              {onlineNowCount} en página ahora
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE5DB] bg-white px-3 py-1.5 text-xs font-bold text-[#121316]">
              {pasantes.length} pasantes totales
            </span>
          </div>
        </div>

        {/* Navegación por las 3 subsecciones */}
        <div className="flex flex-wrap gap-2 border-t border-[#F1ECE2] pt-4">
          <button
            type="button"
            onClick={() => setActiveTab("pagina")}
            className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold transition-all cursor-pointer ${
              activeTab === "pagina"
                ? "bg-[#121316] text-white shadow-sm"
                : "border border-[#EAE5DB] bg-[#FAF7F2] text-[#121316] hover:border-[#F05A28]"
            }`}
          >
            <MaterialIcon name="web" size={16} />
            <span>1. Historial de la página</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] ${
                activeTab === "pagina"
                  ? "bg-[#F05A28] text-white"
                  : "bg-white text-neutral-600"
              }`}
            >
              {pasantes.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("zoom")}
            aria-disabled={LOCK_ZOOM_AND_WEEKLY_COMING_SOON}
            className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold transition-all cursor-pointer ${
              LOCK_ZOOM_AND_WEEKLY_COMING_SOON
                ? activeTab === "zoom"
                  ? "border border-[#F05A28]/50 bg-[#121316]/90 text-white shadow-sm"
                  : "border border-[#EAE5DB] bg-neutral-100 text-neutral-500 hover:border-neutral-300"
                : activeTab === "zoom"
                ? "bg-[#121316] text-white shadow-sm"
                : "border border-[#EAE5DB] bg-[#FAF7F2] text-[#121316] hover:border-[#F05A28]"
            }`}
          >
            <MaterialIcon
              name={LOCK_ZOOM_AND_WEEKLY_COMING_SOON ? "lock" : "videocam"}
              size={16}
            />
            <span>2. Historial de Zoom ({STATIC_ZOOM_MEETING_ID})</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                LOCK_ZOOM_AND_WEEKLY_COMING_SOON
                  ? "bg-orange-100 text-[#F05A28]"
                  : activeTab === "zoom"
                  ? "bg-[#F05A28] text-white"
                  : "bg-white text-neutral-600"
              }`}
            >
              {LOCK_ZOOM_AND_WEEKLY_COMING_SOON
                ? "PRÓXIMAMENTE"
                : zoomSegments.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("resumen")}
            aria-disabled={LOCK_ZOOM_AND_WEEKLY_COMING_SOON}
            className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold transition-all cursor-pointer ${
              LOCK_ZOOM_AND_WEEKLY_COMING_SOON
                ? activeTab === "resumen"
                  ? "border border-[#F05A28]/50 bg-[#121316]/90 text-white shadow-sm"
                  : "border border-[#EAE5DB] bg-neutral-100 text-neutral-500 hover:border-neutral-300"
                : activeTab === "resumen"
                ? "bg-[#121316] text-white shadow-sm"
                : "border border-[#EAE5DB] bg-[#FAF7F2] text-[#121316] hover:border-[#F05A28]"
            }`}
          >
            <MaterialIcon
              name={LOCK_ZOOM_AND_WEEKLY_COMING_SOON ? "lock" : "functions"}
              size={16}
            />
            <span>3. Suma semanal (Zoom + Plataforma)</span>
            {LOCK_ZOOM_AND_WEEKLY_COMING_SOON && (
              <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#F05A28]">
                PRÓXIMAMENTE
              </span>
            )}
          </button>
        </div>
      </header>

      {/* ================================================================
          SUBSECCIÓN 1: HISTORIAL DE LA PÁGINA (TODOS COMPLETAMENTE TODOS)
      ================================================================ */}
      {activeTab === "pagina" && (
        <section className="history-activity-section rounded-3xl border border-[#EAE5DB] bg-white p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1ECE2] pb-4">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#F05A28]">
                BITÁCORA EN TIEMPO REAL · TODOS COMPLETAMENTE TODOS
              </span>
              <h2 className="mt-0.5 text-base sm:text-lg font-extrabold text-[#121316]">
                Registro de entradas, salidas y actividad en la plataforma
              </h2>
              <p className="text-xs text-[#6C707A]">
                Incluye a todos los pasantes de todos los departamentos. Haz clic en cualquiera para ver cada entrada, salida, duración y acción realizada.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <MaterialIcon
                  name="search"
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
                />
                <input
                  type="text"
                  value={pageSearch}
                  onChange={(e) => setPageSearch(e.target.value)}
                  placeholder="Buscar nombre, correo o depto..."
                  className="w-56 rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] pl-8 pr-3 py-1.5 text-xs text-[#121316] focus:border-[#F05A28] focus:bg-white focus:outline-none"
                />
              </div>

              <select
                value={pageDeptFilter}
                onChange={(e) => setPageDeptFilter(e.target.value)}
                aria-label="Filtrar por departamento"
                className="rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-1.5 text-xs font-bold text-[#121316] focus:border-[#F05A28] focus:outline-none"
              >
                <option value="Todos">Todos los departamentos ({pasantes.length})</option>
                <option value="Sin asignar">Sin asignar</option>
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredPagePasantes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E5DFD5] bg-[#FAF7F2]/60 p-8 text-center text-xs text-neutral-500">
              No hay pasantes que coincidan con el filtro seleccionado.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full table-fixed text-left text-xs tabular-nums">
                <colgroup>
                  <col className="w-[30%]" />
                  <col className="w-[14%]" />
                  <col className="w-[24%]" />
                  <col className="w-[14%]" />
                  <col className="w-[18%]" />
                </colgroup>
                <thead className="history-activity-header border-b border-[#EAE5DB] bg-[#FAF7F2] text-[10px] font-extrabold uppercase tracking-wider text-neutral-500">
                  <tr>
                    <th className="py-3 px-3">Pasante / Correo</th>
                    <th className="py-3 px-3 text-center">Departamento</th>
                    <th className="py-3 px-3 text-center">Entrada y salida</th>
                    <th className="py-3 px-3 text-center">Tiempo conectado</th>
                    <th className="py-3 px-3">Última acción</th>
                  </tr>
                </thead>
                <tbody className="history-activity-body divide-y divide-[#F1ECE2]">
                  {filteredPagePasantes.map((p) => {
                    const summary = summarizePasanteTime(p, nowMs);
                    const latest = summary.latestSession;
                    const exitLabel = !latest
                      ? "Sin registro"
                      : summary.isHeartbeatFresh
                      ? "En línea ahora"
                      : formatCrTime(latest.exitedAt || latest.lastActiveAt);

                    return (
                      <tr
                        key={p.id}
                        onClick={() => setSelectedHistoryId(p.id)}
                        className="history-activity-row cursor-pointer transition-colors hover:bg-[#FAF7F2]"
                      >
                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-2.5">
                            <span className="history-activity-avatar flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] text-xs font-black text-[#121316]">
                              {p.name.slice(0, 2).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <p className="font-bold text-[#121316] break-words">
                                {p.name}
                              </p>
                              <p className="text-[10px] text-neutral-500 break-words">
                                {p.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 text-center">
                          <span className="history-activity-pill rounded-full border border-[#EAE5DB] bg-[#FAF7F2] px-2.5 py-0.5 text-[10px] font-bold text-[#121316]">
                            {p.department}
                          </span>
                        </td>

                        <td className="py-3.5 px-2 text-center">
                          <div className="space-y-1.5">
                            <p>
                              <span className="block text-[9px] font-bold uppercase tracking-wide text-neutral-500">
                                Entrada
                              </span>
                              <span className="font-mono text-[10px] font-bold text-[#121316]">
                                {latest ? formatCrTime(latest.enteredAt) : "—"}
                              </span>
                            </p>
                            <p>
                              <span className="block text-[9px] font-bold uppercase tracking-wide text-neutral-500">
                                Salida
                              </span>
                              {summary.isHeartbeatFresh ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-700">
                                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                  En línea
                                </span>
                              ) : (
                                <span className="font-mono text-[10px] font-semibold text-neutral-600">
                                  {exitLabel}
                                </span>
                              )}
                            </p>
                          </div>
                        </td>

                        <td className="py-3.5 px-2 text-center">
                          <div className="flex flex-col items-center gap-1">
                            <span className="font-mono text-[11px] font-extrabold text-[#121316]">
                              {summary.sessions.length > 0
                                ? formatMinutesReadable(summary.totalMinutes)
                                : "0 min"}
                            </span>
                            <span className="history-activity-pill whitespace-nowrap rounded-full bg-[#FAF7F2] border border-[#EAE5DB] px-1.5 py-0.5 text-[9px] font-bold text-neutral-500">
                              {summary.sessions.length}{" "}
                              {summary.sessions.length === 1
                                ? "sesión"
                                : "sesiones"}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-2 align-top">
                          <p className="break-words text-[11px] font-semibold leading-4 text-[#374151]">
                            {summary.latestAction || "Sin actividad"}
                          </p>
                          {summary.activities[0]?.detail && (
                            <p className="break-words text-[9px] leading-4 text-neutral-500">
                              {summary.activities[0].detail}
                            </p>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* ================================================================
          SUBSECCIÓN 2: HISTORIAL DE ZOOM (REUNIÓN ESTÁTICA 81037616585)
      ================================================================ */}
      {activeTab === "zoom" &&
        (LOCK_ZOOM_AND_WEEKLY_COMING_SOON ? (
          <LockedProximamentePanel
            title={`Historial de Zoom (${STATIC_ZOOM_MEETING_ID}) · Bloqueado`}
            subtitle="Esta sección está bloqueada temporalmente para todos los usuarios mientras se habilita la conexión oficial con la cuenta propietaria de Zoom. Estará disponible próximamente."
          />
        ) : (
          <section className="space-y-4">
            {/* Barra de conexión e importación gratuita Zoom */}
          <div className="rounded-3xl border border-[#EAE5DB] bg-white p-5 sm:p-6 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F1ECE2] pb-4">
              <div className="space-y-1">
                <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#F05A28]">
                  REUNIÓN ESTÁTICA DE CONTROL · ZOOM
                </span>
                <h2 className="text-base sm:text-lg font-extrabold text-[#121316]">
                  Participantes por día, entradas, salidas, reingresos y cambios de lugar
                </h2>
                <p className="text-xs text-[#6C707A]">
                  Sala vinculada:{" "}
                  <a
                    href={STATIC_ZOOM_MEETING_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono font-bold text-[#F05A28] underline"
                  >
                    {STATIC_ZOOM_MEETING_URL}
                  </a>{" "}
                  (ID: <span className="font-mono font-bold">{STATIC_ZOOM_MEETING_ID}</span>). Aparecen todos los nombres exactamente como ingresan a Zoom, aunque sean anónimos.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSyncZoomApi}
                  disabled={zoomSyncing}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#F05A28] px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#d94d1e] disabled:opacity-60 cursor-pointer"
                >
                  <MaterialIcon name="sync" size={15} />
                  <span>
                    {zoomSyncing ? "Sincronizando..." : "Sincronizar Zoom API"}
                  </span>
                </button>

                <input
                  ref={csvInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleImportZoomCsv}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => csvInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] px-3.5 py-2 text-xs font-bold text-[#121316] hover:border-[#F05A28] cursor-pointer"
                >
                  <MaterialIcon name="upload_file" size={15} />
                  <span>Importar reporte CSV de Zoom (gratis)</span>
                </button>
              </div>
            </div>

            {zoomFeedback && (
              <div
                className={`rounded-2xl border px-4 py-3 text-xs font-semibold ${
                  zoomFeedback.type === "ok"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : zoomFeedback.type === "warn"
                    ? "border-amber-200 bg-amber-50 text-amber-900"
                    : "border-[#EAE5DB] bg-[#FAF7F2] text-[#374151]"
                }`}
              >
                {zoomFeedback.text}
              </div>
            )}

            {/* Filtros de Zoom */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <MaterialIcon
                    name="search"
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
                  />
                  <input
                    type="text"
                    value={zoomSearch}
                    onChange={(e) => setZoomSearch(e.target.value)}
                    placeholder="Buscar nombre Zoom (ej. Alejandra, Anónimo)..."
                    className="w-64 rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] pl-8 pr-3 py-1.5 text-xs text-[#121316] focus:border-[#F05A28] focus:bg-white focus:outline-none"
                  />
                </div>

                <select
                  value={zoomDayFilter}
                  onChange={(e) => setZoomDayFilter(e.target.value)}
                  aria-label="Filtrar por día"
                  className="rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-1.5 text-xs font-bold text-[#121316] focus:border-[#F05A28] focus:outline-none"
                >
                  <option value="Todos">
                    Todos los días ({availableZoomDates.length})
                  </option>
                  {availableZoomDates.map((d) => (
                    <option key={d} value={d}>
                      {formatCrDateLabel(d)} ({d})
                    </option>
                  ))}
                </select>
              </div>

              <div className="text-[11px] text-[#6C707A]">
                {zoomStatus?.lastSuccessAt
                  ? `Última sincronización: ${formatDateShortCR(
                      zoomStatus.lastSuccessAt
                    )}`
                  : zoomStatus?.configured
                  ? "Credenciales API listas en .env.local"
                  : "Pendiente de credenciales Zoom OAuth en .env.local o CSV gratuito"}
              </div>
            </div>
          </div>

          {/* Lista por días */}
          {visibleZoomDays.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#E5DFD5] bg-white p-8 text-center space-y-2">
              <MaterialIcon
                name="videocam_off"
                size={32}
                className="mx-auto text-neutral-400"
              />
              <p className="text-sm font-bold text-[#121316]">
                Aún no hay registros de Zoom sincronizados para la reunión {STATIC_ZOOM_MEETING_ID}
              </p>
              <p className="text-xs text-[#6C707A] max-w-xl mx-auto">
                {zoomStatus?.lastError
                  ? zoomStatus.lastError
                  : "Presiona «Sincronizar Zoom API» cuando las variables ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID y ZOOM_CLIENT_SECRET estén en .env.local, o usa «Importar reporte CSV de Zoom (gratis)» para cargar el historial exportado."}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {visibleZoomDays.map((day) => (
                <div
                  key={day.date}
                  className="rounded-3xl border border-[#EAE5DB] bg-white p-5 shadow-2xs space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1ECE2] pb-3">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#F05A28]">
                        {day.date}
                      </span>
                      <h3 className="text-base font-extrabold text-[#121316]">
                        {day.dateLabel}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="rounded-full border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-1 font-bold text-[#121316]">
                        {day.totalParticipants} participantes
                      </span>
                      <span className="rounded-full bg-[#121316] px-3 py-1 font-mono font-bold text-white">
                        Total acumulado: {formatMinutesReadable(day.totalMinutes)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {day.entries.map((entry) => {
                      const matched = resolvePasanteMatch(
                        entry.displayName,
                        entry.userEmail,
                        pasantes,
                        zoomAliases
                      );
                      const nameKey = normalizeNameKey(entry.displayName);

                      return (
                        <div
                          key={entry.key}
                          className="rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2]/60 p-4 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-black text-[#121316]">
                                  {entry.displayName}
                                </span>
                                {entry.aliasesUsed.length > 1 && (
                                  <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800">
                                    También apareció como:{" "}
                                    {entry.aliasesUsed.slice(1).join(", ")}
                                  </span>
                                )}
                                {entry.reentriesCount > 0 && (
                                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                                    Volvió a entrar ({entry.reentriesCount}{" "}
                                    {entry.reentriesCount === 1
                                      ? "reingreso"
                                      : "reingresos"}
                                    )
                                  </span>
                                )}
                                {entry.placeChangesCount > 0 && (
                                  <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-extrabold text-purple-800">
                                    Cambio de dispositivo/lugar (
                                    {entry.placeChangesCount})
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-[#6C707A]">
                                {entry.userEmail
                                  ? `Correo Zoom: ${entry.userEmail}`
                                  : "Sin correo visible en Zoom"}
                                {matched
                                  ? ` · Vinculado en plataforma a: ${matched.name} (${matched.email})`
                                  : ""}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              {nameKey && (
                                <select
                                  value={
                                    zoomAliases[nameKey] ||
                                    matched?.email ||
                                    ""
                                  }
                                  onChange={(e) => {
                                    AdminStateService.setZoomPersonAlias(
                                      nameKey,
                                      e.target.value
                                    );
                                    setZoomAliases(
                                      AdminStateService.getZoomPersonAliases()
                                    );
                                  }}
                                  aria-label={`Vincular ${entry.displayName} con pasante`}
                                  className="rounded-xl border border-[#EAE5DB] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#121316] focus:border-[#F05A28] focus:outline-none"
                                >
                                  <option value="">
                                    Vincular con pasante (si es repetido)...
                                  </option>
                                  {pasantes.map((p) => (
                                    <option key={p.id} value={p.email}>
                                      {p.name} ({p.department})
                                    </option>
                                  ))}
                                </select>
                              )}
                              <span className="rounded-xl bg-white border border-[#EAE5DB] px-3 py-1 font-mono text-xs font-extrabold text-[#121316]">
                                {formatMinutesReadable(entry.totalMinutes)}
                              </span>
                            </div>
                          </div>

                          {/* Tramos exactos de entrada, salida, reingresos y cambios */}
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                            {entry.timeline.map((t, idx) => (
                              <div
                                key={t.segmentId}
                                className="rounded-xl border border-[#EAE5DB] bg-white p-2.5 text-[11px] space-y-1"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    className={`font-extrabold ${
                                      t.eventKind === "cambio_lugar"
                                        ? "text-purple-700"
                                        : t.eventKind === "reingreso"
                                        ? "text-amber-700"
                                        : "text-emerald-700"
                                    }`}
                                  >
                                    #{idx + 1} · {t.eventLabel}
                                  </span>
                                  <span className="font-mono font-bold text-[#121316]">
                                    {t.durationMinutes} min
                                  </span>
                                </div>
                                <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-[#374151]">
                                  <span>In: {formatCrTime(t.joinTimeMs)}</span>
                                  <span>
                                    Out ({t.exitLabel}):{" "}
                                    {formatCrTime(t.leaveTimeMs)}
                                  </span>
                                </div>
                                {t.detailNote && (
                                  <p className="text-[10px] text-neutral-500">
                                    {t.detailNote}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ))}

      {/* ================================================================
          SUBSECCIÓN 3: SUMA SEMANAL / RANGO DE DÍAS (ZOOM + PLATAFORMA)
      ================================================================ */}
      {activeTab === "resumen" &&
        (LOCK_ZOOM_AND_WEEKLY_COMING_SOON ? (
          <LockedProximamentePanel
            title="Suma semanal (Zoom + Plataforma) · Bloqueado"
            subtitle="El consolidado semanal de horas en Zoom y en plataforma está bloqueado temporalmente para todos los usuarios y se activará próximamente junto con la integración de Zoom."
          />
        ) : (
          <section className="space-y-4">
            <div className="rounded-3xl border border-[#EAE5DB] bg-white p-5 sm:p-6 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F1ECE2] pb-4">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#F05A28]">
                  CONSOLIDADO POR RANGO DE DÍAS · ZOOM + PLATAFORMA
                </span>
                <h2 className="mt-0.5 text-base sm:text-lg font-extrabold text-[#121316]">
                  Suma total de tiempo conectado por persona
                </h2>
                <p className="text-xs text-[#6C707A]">
                  Ejemplo: del 1 al 5 o de lunes a viernes, suma automáticamente las horas/minutos conectados en Zoom y en la página, mostrando correo y departamento para distinguir nombres repetidos.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const wk = getMondayToFridayCurrentWeek(todayCR);
                    setRangeFrom(wk.from);
                    setRangeTo(wk.to);
                  }}
                  className="rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-1.5 text-xs font-bold text-[#121316] hover:border-[#F05A28] cursor-pointer"
                >
                  Esta semana (Lun-Vie)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const r15 = getDays1To5Range(todayCR);
                    setRangeFrom(r15.from);
                    setRangeTo(r15.to);
                  }}
                  className="rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-1.5 text-xs font-bold text-[#121316] hover:border-[#F05A28] cursor-pointer"
                >
                  Días 1 al 5 del mes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRangeFrom(addDaysStr(todayCR, -6));
                    setRangeTo(todayCR);
                  }}
                  className="rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-1.5 text-xs font-bold text-[#121316] hover:border-[#F05A28] cursor-pointer"
                >
                  Últimos 7 días
                </button>
              </div>
            </div>

            {/* Rango personalizado + buscador */}
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-[10px] font-extrabold uppercase tracking-wider text-neutral-500 mb-1">
                  Desde
                </label>
                <input
                  type="date"
                  value={rangeFrom}
                  onChange={(e) => setRangeFrom(e.target.value)}
                  className="rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-1.5 text-xs font-bold text-[#121316]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-extrabold uppercase tracking-wider text-neutral-500 mb-1">
                  Hasta
                </label>
                <input
                  type="date"
                  value={rangeTo}
                  onChange={(e) => setRangeTo(e.target.value)}
                  className="rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-1.5 text-xs font-bold text-[#121316]"
                />
              </div>
              <div className="flex-1 min-w-[200px]">
                <label className="block text-[10px] font-extrabold uppercase tracking-wider text-neutral-500 mb-1">
                  Buscar persona / correo / alias Zoom
                </label>
                <input
                  type="text"
                  value={summarySearch}
                  onChange={(e) => setSummarySearch(e.target.value)}
                  placeholder="Ej. Anita, Alejandra, correo..."
                  className="w-full rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-1.5 text-xs text-[#121316] focus:border-[#F05A28] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-extrabold uppercase tracking-wider text-neutral-500 mb-1">
                  Departamento
                </label>
                <select
                  value={summaryDeptFilter}
                  onChange={(e) => setSummaryDeptFilter(e.target.value)}
                  className="rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-1.5 text-xs font-bold text-[#121316]"
                >
                  <option value="Todos">Todos</option>
                  {departments.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                  <option value="Solo registro en Zoom">Solo en Zoom</option>
                </select>
              </div>
            </div>

            {/* Tarjetas de totales */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <div className="rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2] p-3.5">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-500">
                  Con actividad en rango
                </p>
                <p className="mt-1 font-mono text-xl font-black text-[#121316]">
                  {summaryTotals.activePeople}
                </p>
              </div>
              <div className="rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2] p-3.5">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-500">
                  Total en Zoom
                </p>
                <p className="mt-1 font-mono text-xl font-black text-blue-700">
                  {formatMinutesReadable(summaryTotals.totalZoomMin)}
                </p>
              </div>
              <div className="rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2] p-3.5">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-500">
                  Total en Plataforma
                </p>
                <p className="mt-1 font-mono text-xl font-black text-emerald-700">
                  {formatMinutesReadable(summaryTotals.totalWebMin)}
                </p>
              </div>
              <div className="rounded-2xl bg-[#121316] p-3.5 text-white">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-400">
                  Suma Combinada
                </p>
                <p className="mt-1 font-mono text-xl font-black text-[#F05A28]">
                  {formatMinutesReadable(summaryTotals.totalCombinedMin)}
                </p>
              </div>
            </div>
          </div>

          {/* Tabla consolidada */}
          <div className="rounded-3xl border border-[#EAE5DB] bg-white p-5 sm:p-6 shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#EAE5DB] bg-[#FAF7F2] text-[10px] font-extrabold uppercase tracking-wider text-neutral-500">
                  <tr>
                    <th className="py-3 px-3">Persona (Nombre · Correo · Depto)</th>
                    <th className="py-3 px-3">Nombre(s) en Zoom</th>
                    <th className="py-3 px-3">Tiempo en Zoom</th>
                    <th className="py-3 px-3">Tiempo en Plataforma</th>
                    <th className="py-3 px-3">Suma Total</th>
                    <th className="py-3 px-3">Días activos</th>
                    <th className="py-3 px-3 text-right">Desglose</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1ECE2]">
                  {combinedSummaryRows.map((row) => {
                    const isExpanded = expandedSummaryKey === row.rowKey;
                    const dayEntries = Object.entries(row.dailyMap).sort((a, b) =>
                      b[0].localeCompare(a[0])
                    );

                    return (
                      <React.Fragment key={row.rowKey}>
                        <tr className="hover:bg-[#FAF7F2]">
                          <td className="py-3.5 px-3">
                            <p className="font-bold text-[#121316]">
                              {row.displayName}
                            </p>
                            <p className="text-[10px] text-neutral-500">
                              {row.email || "Sin correo"} ·{" "}
                              <span className="font-semibold">
                                {row.department || "Sin asignar"}
                              </span>
                            </p>
                          </td>

                          <td className="py-3.5 px-3">
                            {row.zoomAliases.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {row.zoomAliases.map((alias) => (
                                  <span
                                    key={alias}
                                    className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-800"
                                  >
                                    {alias}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-[11px] text-neutral-400">
                                Sin ingreso Zoom en rango
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-3 font-mono font-bold text-blue-700 whitespace-nowrap">
                            {formatMinutesReadable(row.zoomMinutes)}
                            {row.zoomJoins > 0 && (
                              <span className="block text-[10px] font-sans font-normal text-neutral-500">
                                {row.zoomJoins}{" "}
                                {row.zoomJoins === 1 ? "ingreso" : "ingresos"}
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-3 font-mono font-bold text-emerald-700 whitespace-nowrap">
                            {formatMinutesReadable(row.platformMinutes)}
                            {row.platformSessions > 0 && (
                              <span className="block text-[10px] font-sans font-normal text-neutral-500">
                                {row.platformSessions}{" "}
                                {row.platformSessions === 1
                                  ? "sesión"
                                  : "sesiones"}
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <span className="inline-flex items-center rounded-xl bg-[#121316] px-3 py-1 font-mono font-black text-white">
                              {formatMinutesReadable(row.totalMinutes)}
                            </span>
                          </td>

                          <td className="py-3.5 px-3 font-mono font-bold text-[#121316]">
                            {row.activeDays}
                          </td>

                          <td className="py-3.5 px-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedSummaryKey(
                                  isExpanded ? null : row.rowKey
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-xl border border-[#EAE5DB] bg-white px-3 py-1.5 text-[11px] font-bold text-[#121316] hover:border-[#F05A28] cursor-pointer"
                            >
                              <MaterialIcon
                                name={
                                  isExpanded ? "expand_less" : "expand_more"
                                }
                                size={14}
                              />
                              <span>{isExpanded ? "Ocultar" : "Por día"}</span>
                            </button>
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="bg-[#FAF7F2]/80">
                            <td colSpan={7} className="px-4 py-3">
                              {dayEntries.length === 0 ? (
                                <p className="text-xs text-neutral-500">
                                  Sin actividad registrada en el rango {rangeFrom} al{" "}
                                  {rangeTo}.
                                </p>
                              ) : (
                                <div className="flex flex-wrap gap-2">
                                  {dayEntries.map(([dt, vals]) => (
                                    <div
                                      key={dt}
                                      className="rounded-xl border border-[#EAE5DB] bg-white px-3 py-2 text-[11px] space-y-0.5"
                                    >
                                      <p className="font-bold text-[#121316]">
                                        {formatCrDateLabel(dt)}
                                      </p>
                                      <p className="font-mono text-blue-700">
                                        Zoom: {formatMinutesReadable(vals.zoomMin)}
                                      </p>
                                      <p className="font-mono text-emerald-700">
                                        Página:{" "}
                                        {formatMinutesReadable(vals.webMin)}
                                      </p>
                                      <p className="font-mono font-extrabold text-[#121316]">
                                        Suma:{" "}
                                        {formatMinutesReadable(
                                          vals.zoomMin + vals.webMin
                                        )}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      ))}

      {/* Modal de historial completo al hacer clic sobre un pasante (Subsección 1) */}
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

              <div className="grid grid-cols-3 gap-3 border-b border-[#EAE5DB] bg-[#FAF7F2] px-6 py-4 text-center">
                <div className="rounded-2xl border border-[#EAE5DB] bg-white p-3">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-500">
                    Tiempo total en página
                  </p>
                  <p className="mt-1 font-mono text-lg font-black text-[#121316]">
                    {formatMinutesReadable(summary.totalMinutes)}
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-6 overflow-y-auto">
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
                          s.isActive && nowMs > 0 && nowMs - s.lastActiveAt < 90000;
                        const effectiveEnd =
                          s.exitedAt ||
                          (liveActive
                            ? Math.max(nowMs, s.lastActiveAt)
                            : s.lastActiveAt);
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
                                  ? `En curso · ${formatMinutesReadable(mins)}`
                                  : `Duración: ${formatMinutesReadable(mins)}`}
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-2 text-[11px]">
                              <div className="rounded-xl bg-white border border-[#EAE5DB] px-2.5 py-1.5">
                                <span className="text-neutral-400 block text-[10px]">
                                  Hora de entrada
                                </span>
                                <span className="font-mono font-bold text-[#121316]">
                                  {formatCrTime(s.enteredAt)}
                                </span>
                              </div>
                              <div className="rounded-xl bg-white border border-[#EAE5DB] px-2.5 py-1.5">
                                <span className="text-neutral-400 block text-[10px]">
                                  Hora de salida
                                </span>
                                <span className="font-mono font-bold text-[#121316]">
                                  {liveActive
                                    ? "Activo ahora"
                                    : formatCrTime(s.exitedAt || s.lastActiveAt)}
                                </span>
                              </div>
                            </div>

                            {s.lastRoute && (
                              <p className="text-[11px] text-neutral-500">
                                Última sección:{" "}
                                <span className="font-mono">{s.lastRoute}</span>
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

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
