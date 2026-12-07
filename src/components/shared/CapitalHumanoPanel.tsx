"use client";

import React, { useEffect, useMemo, useState } from "react";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import {
  evaluateEntryWindow,
  formatTime12hCR,
  getCostaRicaNow,
} from "@/src/lib/time/costaRicaTime";
import { AdminStateService } from "@/src/services/adminStateService";
import {
  INITIAL_ATTENDANCE_CONFIG,
  type AbsenceReport,
  type AttendanceConfig,
  type AttendanceDailyCode,
  type AttendanceRecord,
  type AttendanceShift,
  type LeaderUser,
  type PasanteUser,
  type SuggestionMailboxItem,
} from "@/src/services/adminTypes";

const STATIC_ZOOM_URL = "https://us06web.zoom.us/j/81037616585";

interface CapitalHumanoPanelProps {
  userEmail: string;
  userName: string;
  canConfigureControl: boolean; // Solo Líder de Capital Humano (y SuperAdmin)
}

interface CollaboratorRow {
  email: string;
  name: string;
  role: "pasante" | "lider";
  department: string;
}

const WEEKDAY_BUTTONS = [
  { day: 1, label: "L" },
  { day: 2, label: "M" },
  { day: 3, label: "M" },
  { day: 4, label: "J" },
  { day: 5, label: "V" },
  { day: 6, label: "S" },
  { day: 0, label: "D" },
];

export function CapitalHumanoPanel({
  userEmail,
  userName,
  canConfigureControl,
}: CapitalHumanoPanelProps) {
  const [activeTab, setActiveTab] = useState<"codigo" | "reporte" | "config">(
    "codigo"
  );
  const [activeShift, setActiveShift] = useState<AttendanceShift>(() => {
    const cr = getCostaRicaNow();
    return cr.hour >= 11 ? "afternoon" : "morning";
  });
  const [crClock, setCrClock] = useState(() => getCostaRicaNow());

  const [config, setConfig] = useState<AttendanceConfig>(
    INITIAL_ATTENDANCE_CONFIG
  );
  const [codes, setCodes] = useState<AttendanceDailyCode[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [absences, setAbsences] = useState<AbsenceReport[]>([]);
  const [suggestions, setSuggestions] = useState<SuggestionMailboxItem[]>([]);
  const [pasantes, setPasantes] = useState<PasanteUser[]>([]);
  const [leaders, setLeaders] = useState<LeaderUser[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);

  // Filtros de código en vivo
  const [liveFilter, setLiveFilter] = useState<
    "todos" | "a_tiempo" | "tardia" | "horario_especial" | "pendientes"
  >("todos");
  const [copiedFlag, setCopiedFlag] = useState<string | null>(null);

  // Filtros de reporte general
  const [searchQuery, setSearchQuery] = useState("");
  const [deptFilter, setDeptFilter] = useState("Todos");
  const [periodFilter, setPeriodFilter] = useState<"hoy" | "semana" | "mes">(
    "hoy"
  );
  const [statusFilter, setStatusFilter] = useState<
    "todos" | "a_tiempo" | "tardia" | "horario_especial" | "ausencia"
  >("todos");
  const [roleFilter, setRoleFilter] = useState<"todos" | "pasante" | "lider">(
    "todos"
  );
  const [selectedCollabEmail, setSelectedCollabEmail] = useState<string | null>(
    null
  );

  // Configuración editable (solo Líder Capital Humano)
  const [draftConfig, setDraftConfig] = useState<AttendanceConfig>(
    INITIAL_ATTENDANCE_CONFIG
  );
  const [configDirty, setConfigDirty] = useState(false);
  const [overrideDate, setOverrideDate] = useState(() => getCostaRicaNow().dateStr);
  const [overrideMorning, setOverrideMorning] = useState("10:50");
  const [overrideAfternoon, setOverrideAfternoon] = useState("15:50");
  const [holidayDate, setHolidayDate] = useState("");
  const [holidayLabel, setHolidayLabel] = useState("");
  const [configNotice, setConfigNotice] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      const nextCfg = AdminStateService.getAttendanceConfig();
      setConfig(nextCfg);
      setCodes(AdminStateService.getAttendanceCodes());
      setRecords(AdminStateService.getAttendanceRecords());
      setAbsences(AdminStateService.getAbsences());
      setSuggestions(AdminStateService.getSuggestions());
      setPasantes(AdminStateService.getPasantes());
      setLeaders(AdminStateService.getLeaders());
      setDepartments(
        AdminStateService.getDepartments().filter((d) => d !== "Sin asignar")
      );
      if (!configDirty) {
        setDraftConfig(nextCfg);
      }
    };

    const t = window.setTimeout(sync, 0);
    const unsub = AdminStateService.subscribeLiveState(sync, 1800);
    const clockId = window.setInterval(() => setCrClock(getCostaRicaNow()), 1000);
    return () => {
      window.clearTimeout(t);
      window.clearInterval(clockId);
      unsub();
    };
  }, [configDirty]);

  const allCollaborators = useMemo<CollaboratorRow[]>(() => {
    const map = new Map<string, CollaboratorRow>();
    for (const l of leaders) {
      if (l.status === "bloqueado") continue;
      map.set(l.email.toLowerCase(), {
        email: l.email,
        name: l.name,
        role: "lider",
        department: l.sector || "Sin asignar",
      });
    }
    for (const p of pasantes) {
      if (p.status === "pendiente_departamento" || p.department === "Sin asignar") {
        continue;
      }
      if (!map.has(p.email.toLowerCase())) {
        map.set(p.email.toLowerCase(), {
          email: p.email,
          name: p.name,
          role: "pasante",
          department: p.department,
        });
      }
    }
    return Array.from(map.values());
  }, [leaders, pasantes]);

  const activeCodeObj = useMemo(() => {
    return (
      codes.find(
        (c) => c.date === crClock.dateStr && c.shift === activeShift
      ) || null
    );
  }, [activeShift, codes, crClock.dateStr]);

  const activeCode = activeCodeObj?.code || "------";
  const windowEval = useMemo(
    () => evaluateEntryWindow(crClock, activeShift, config),
    [activeShift, config, crClock]
  );

  const todayShiftRecords = useMemo(
    () =>
      records.filter(
        (r) => r.date === crClock.dateStr && r.shift === activeShift
      ),
    [activeShift, crClock.dateStr, records]
  );

  const departmentBreakdown = useMemo(() => {
    const counts = new Map<string, { total: number; done: number }>();
    for (const c of allCollaborators) {
      const cur = counts.get(c.department) || { total: 0, done: 0 };
      cur.total += 1;
      if (
        todayShiftRecords.some(
          (r) => r.userEmail.toLowerCase() === c.email.toLowerCase()
        )
      ) {
        cur.done += 1;
      }
      counts.set(c.department, cur);
    }
    return Array.from(counts.entries());
  }, [allCollaborators, todayShiftRecords]);

  const liveRows = useMemo(() => {
    return allCollaborators
      .map((collab) => {
        const rec = todayShiftRecords.find(
          (r) => r.userEmail.toLowerCase() === collab.email.toLowerCase()
        );
        return { collab, rec };
      })
      .filter(({ rec }) => {
        if (liveFilter === "todos") return true;
        if (liveFilter === "pendientes") return !rec;
        return rec?.status === liveFilter;
      });
  }, [allCollaborators, liveFilter, todayShiftRecords]);

  const platformLoginLink =
    typeof window !== "undefined"
      ? `${window.location.origin}/login`
      : "https://sistema-de-control-de-nuevos-pasant.vercel.app/login";

  const whatsappMessage = useMemo(() => {
    return `Buenas tardes, estimados Project Managers:
Comparto los datos de acceso para nuestra sesión de hoy:
🔗 Enlace de ingreso (Zoom): ${STATIC_ZOOM_URL}
🔑 Código de asistencia: ${activeCode}
💻 Enlace de plataforma (iniciar sesión): ${platformLoginLink}
Horarios por país:
- 1:00 p. m. 🇨🇷 CR | 🇬🇹 GT | 🇸🇻 SV | 🇲🇽 MX
- 2:00 p. m. 🇵🇦 PA | 🇨🇴 CO | 🇵🇪 PE
- 3:00 p. m. 🇻🇪 VE
- 4:00 p. m. 🇦🇷 AR | 🇨🇱 CL | 🇺🇾 UY
Les agradecemos conectarse con unos minutos de anticipación para iniciar puntualmente.
📌 Instrucciones:
1. Entra al enlace de la plataforma e inicia sesión con tu correo y contraseña.
2. Ve a la sección de "Asistencia" e ingresa el código del día.
3. En caso de presentar algún inconveniente y no poder asistir, inicia sesión en la plataforma, ve a la sección de "Ausencias y buzón" y marca tu ausencia indicando el motivo.`;
  }, [activeCode, platformLoginLink]);

  async function copyText(flag: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedFlag(flag);
      window.setTimeout(() => setCopiedFlag(null), 2200);
    } catch {
      // Sin acceso al portapapeles
    }
  }

  // Reporte completo filtrable por período, depto, estado y rol
  const periodRecords = useMemo(() => {
    const baseDate = new Date(crClock.year, crClock.month, crClock.day);
    return records.filter((r) => {
      if (periodFilter === "hoy") return r.date === crClock.dateStr;
      const [y, m, d] = r.date.split("-").map(Number);
      if (!y || !m || !d) return false;
      const diffDays =
        (baseDate.getTime() - new Date(y, m - 1, d).getTime()) /
        (1000 * 60 * 60 * 24);
      if (periodFilter === "semana") return diffDays >= 0 && diffDays <= 7;
      return y === crClock.year && m - 1 === crClock.month;
    });
  }, [crClock.day, crClock.month, crClock.year, crClock.dateStr, periodFilter, records]);

  const reportCollaborators = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allCollaborators
      .filter((c) => {
        if (deptFilter !== "Todos" && c.department !== deptFilter) return false;
        if (roleFilter !== "todos" && c.role !== roleFilter) return false;
        if (
          q &&
          !c.name.toLowerCase().includes(q) &&
          !c.email.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .map((c) => {
        const userRecs = periodRecords.filter(
          (r) => r.userEmail.toLowerCase() === c.email.toLowerCase()
        );
        const userAbsences = absences.filter(
          (a) => a.userEmail.toLowerCase() === c.email.toLowerCase()
        );
        const tardies = userRecs.filter((r) => r.status === "tardia").length;
        const specialCount = userRecs.filter(
          (r) => r.status === "horario_especial" || r.specialSchedule
        ).length;
        const onTimeCount = userRecs.filter(
          (r) => r.status === "a_tiempo"
        ).length;
        const latestRec = userRecs[0] || null;
        return {
          collab: c,
          userRecs,
          userAbsences,
          tardies,
          specialCount,
          onTimeCount,
          latestRec,
        };
      })
      .filter((row) => {
        if (statusFilter === "todos") return true;
        if (statusFilter === "ausencia") return row.userAbsences.length > 0;
        return row.userRecs.some((r) => r.status === statusFilter);
      });
  }, [
    absences,
    allCollaborators,
    deptFilter,
    periodRecords,
    roleFilter,
    searchQuery,
    statusFilter,
  ]);

  const selectedCollabDetail =
    reportCollaborators.find(
      (r) => r.collab.email.toLowerCase() === selectedCollabEmail?.toLowerCase()
    ) || reportCollaborators[0] || null;

  function handleExportCsv() {
    const headers = [
      "Nombre",
      "Correo",
      "Rol",
      "Departamento",
      "Fecha",
      "Jornada",
      "Hora CR",
      "Hora Local",
      "Estado",
      "Retraso (min)",
      "Motivo / Horario Especial",
    ];
    const lines = [headers.join(",")];
    for (const r of periodRecords) {
      const reason = r.specialSchedule
        ? `Horario especial: ${r.specialScheduleDetail || ""}`
        : [r.lateReasonCategory, r.lateReasonDetail].filter(Boolean).join(" - ");
      lines.push(
        [
          `"${r.userName}"`,
          `"${r.userEmail}"`,
          r.userRole,
          `"${r.department}"`,
          r.date,
          r.shift === "morning" ? "Mañana" : "Tarde",
          r.checkInTimeCR,
          `"${r.checkInLocalTime}"`,
          r.status,
          r.delayMinutes,
          `"${reason.replace(/"/g, "'")}"`,
        ].join(",")
      );
    }
    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `reporte-asistencia-${crClock.dateStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleSaveConfig(e: React.FormEvent) {
    e.preventDefault();
    const updated: AttendanceConfig = {
      ...draftConfig,
      updatedBy: userName || userEmail,
      updatedAt: Date.now(),
    };
    AdminStateService.updateAttendanceConfig(updated);
    setConfigDirty(false);
    setConfigNotice(
      "Configuración guardada y aplicada en tiempo real a todos los pasantes y líderes."
    );
    window.setTimeout(() => setConfigNotice(null), 4000);
  }

  function handleAddDateOverride() {
    if (!overrideDate) return;
    const filtered = (draftConfig.controlDateOverrides || []).filter(
      (o) => o.date !== overrideDate
    );
    const nextConfig: AttendanceConfig = {
      ...draftConfig,
      controlDateOverrides: [
        ...filtered,
        {
          date: overrideDate,
          morningControlTime: overrideMorning,
          afternoonControlTime: overrideAfternoon,
        },
      ],
    };
    setDraftConfig(nextConfig);
    setConfigDirty(true);
  }

  function handleRemoveDateOverride(date: string) {
    setDraftConfig({
      ...draftConfig,
      controlDateOverrides: (draftConfig.controlDateOverrides || []).filter(
        (o) => o.date !== date
      ),
    });
    setConfigDirty(true);
  }

  function handleAddHoliday() {
    if (!holidayDate || !holidayLabel.trim()) return;
    setDraftConfig({
      ...draftConfig,
      holidays: [
        ...(draftConfig.holidays || []).filter((h) => h.date !== holidayDate),
        { date: holidayDate, label: holidayLabel.trim() },
      ],
    });
    setHolidayDate("");
    setHolidayLabel("");
    setConfigDirty(true);
  }

  const totalTardies = periodRecords.filter((r) => r.status === "tardia").length;
  const totalSpecial = periodRecords.filter(
    (r) => r.status === "horario_especial" || r.specialSchedule
  ).length;
  const avgAttendancePct =
    allCollaborators.length > 0
      ? Math.min(
          100,
          Math.round(
            (new Set(periodRecords.map((r) => r.userEmail.toLowerCase())).size /
              allCollaborators.length) *
              100
          )
        )
      : 0;

  return (
    <div className="space-y-6 pb-10">
      {/* Cabecera única de Capital Humano con selector de botones */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
            CAPITAL HUMANO · HORA OFICIAL CR ({crClock.formattedClock})
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#121316]">
            {activeTab === "codigo"
              ? "Código del día y Sesión de Zoom"
              : activeTab === "reporte"
              ? "Reporte de asistencia y Buzón"
              : "Configuración de asistencia y Control"}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#EAE5DB] bg-white p-1.5 shadow-xs">
          <button
            type="button"
            onClick={() => setActiveTab("codigo")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              activeTab === "codigo"
                ? "bg-[#121316] text-white shadow-sm"
                : "text-neutral-600 hover:bg-[#FAF7F2] hover:text-[#121316]"
            }`}
          >
            Código y Zoom
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("reporte")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              activeTab === "reporte"
                ? "bg-[#F05A28] text-white shadow-sm"
                : "text-neutral-600 hover:bg-[#FAF7F2] hover:text-[#121316]"
            }`}
          >
            Reporte y Buzón
          </button>
          {canConfigureControl && (
            <button
              type="button"
              onClick={() => setActiveTab("config")}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
                activeTab === "config"
                  ? "bg-[#121316] text-white shadow-sm"
                  : "text-neutral-600 hover:bg-[#FAF7F2] hover:text-[#121316]"
              }`}
            >
              Configuración
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: CÓDIGO DEL DÍA + ZOOM + WHATSAPP + REGISTROS EN TIEMPO REAL */}
      {activeTab === "codigo" && (
        <div className="space-y-6">
          {/* Selector de jornada + botones regenerar / copiar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1.5 rounded-2xl border border-[#EAE5DB] bg-white p-1">
              <button
                type="button"
                onClick={() => setActiveShift("morning")}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  activeShift === "morning"
                    ? "bg-[#121316] text-white"
                    : "text-neutral-600 hover:text-[#121316]"
                }`}
              >
                Mañana · {formatTime12hCR(config.morningEntryTime)}
              </button>
              <button
                type="button"
                onClick={() => setActiveShift("afternoon")}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  activeShift === "afternoon"
                    ? "bg-[#121316] text-white"
                    : "text-neutral-600 hover:text-[#121316]"
                }`}
              >
                Tarde · {formatTime12hCR(config.afternoonEntryTime)}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  AdminStateService.regenerateAttendanceCode(
                    crClock.dateStr,
                    activeShift,
                    userName || userEmail
                  )
                }
                className="rounded-xl border border-[#E5DFD5] bg-white px-4 py-2 text-xs font-bold text-[#121316] hover:border-[#F05A28] hover:text-[#F05A28] transition-colors cursor-pointer"
              >
                Regenerar código
              </button>
              <button
                type="button"
                onClick={() => copyText("zoom-msg", whatsappMessage)}
                className="rounded-xl bg-[#F05A28] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#E04D1B] transition-colors cursor-pointer"
              >
                {copiedFlag === "zoom-msg"
                  ? "¡Copiado para Zoom!"
                  : "Copiar para Zoom"}
              </button>
            </div>
          </div>

          {/* Grid superior: Código 6 dígitos (7 cols) + KPIs y Avance por dept (5 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rounded-3xl bg-[#131418] p-6 text-white shadow-xl flex flex-col justify-between space-y-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-neutral-400">
                  CÓDIGO ACTIVO ·{" "}
                  {activeShift === "morning" ? "JORNADA MAÑANA" : "JORNADA TARDE"}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${
                    windowEval.status === "open"
                      ? "bg-emerald-500/20 text-emerald-300"
                      : windowEval.status === "late"
                      ? "bg-amber-500/20 text-amber-300"
                      : "bg-white/10 text-neutral-300"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      windowEval.status === "open"
                        ? "bg-emerald-400 animate-pulse"
                        : windowEval.status === "late"
                        ? "bg-amber-400"
                        : "bg-neutral-400"
                    }`}
                  />
                  {windowEval.status === "open"
                    ? "Abierto"
                    : windowEval.status === "late"
                    ? "Ventana tardía"
                    : windowEval.status === "upcoming"
                    ? "Programado"
                    : "Cerrado"}
                </span>
              </div>

              {/* Los 6 dígitos aleatorios */}
              <div className="grid grid-cols-6 gap-2 sm:gap-3">
                {activeCode.split("").map((digit, idx) => (
                  <div
                    key={idx}
                    className="flex h-16 sm:h-20 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.06] font-mono text-2xl sm:text-4xl font-black text-white shadow-inner"
                  >
                    {digit}
                  </div>
                ))}
              </div>

              {/* Barra de ventana */}
              <div className="space-y-2">
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-[#F05A28] transition-all duration-500"
                    style={{ width: `${windowEval.progressPercent}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono text-neutral-400">
                  <span>Abrió {formatTime12hCR(windowEval.openHHMM)}</span>
                  <span className="text-white font-bold">
                    {windowEval.status === "open"
                      ? `${windowEval.minutesRemainingToClose} min restantes`
                      : windowEval.status === "upcoming"
                      ? `Abre en ${windowEval.minutesUntilOpen} min`
                      : "Ventana puntual cerrada"}
                  </span>
                  <span>Cierra {formatTime12hCR(windowEval.closeHHMM)}</span>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-xs text-neutral-300">
                Mensaje rápido:{" "}
                <span className="font-semibold text-white">
                  &ldquo;Código de asistencia de hoy: {activeCode} · válido hasta{" "}
                  {formatTime12hCR(windowEval.closeHHMM)}&rdquo;
                </span>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-3xl bg-[#F05A28] p-5 text-white shadow-md">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-orange-100">
                    REGISTRADOS
                  </p>
                  <p className="mt-2 text-3xl font-black">
                    {todayShiftRecords.length}
                    <span className="text-base font-bold opacity-80">
                      {" "}
                      / {allCollaborators.length}
                    </span>
                  </p>
                </div>
                <div className="rounded-3xl border border-[#EAE5DB] bg-white p-5 shadow-xs">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-400">
                    PENDIENTES
                  </p>
                  <p className="mt-2 text-3xl font-black text-[#121316]">
                    {Math.max(0, allCollaborators.length - todayShiftRecords.length)}
                  </p>
                </div>
              </div>

              <div className="rounded-3xl border border-[#EAE5DB] bg-white p-5 shadow-xs space-y-3">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-400">
                  AVANCE POR DEPARTAMENTO
                </p>
                {departmentBreakdown.length === 0 ? (
                  <p className="text-xs text-[#6C707A]">
                    Sin colaboradores asignados aún.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {departmentBreakdown.map(([dept, stat]) => {
                      const pct =
                        stat.total > 0
                          ? Math.round((stat.done / stat.total) * 100)
                          : 0;
                      return (
                        <div key={dept} className="space-y-1">
                          <div className="flex items-center justify-between text-xs font-bold text-[#121316]">
                            <span className="truncate">{dept}</span>
                            <span className="font-mono text-neutral-500">
                              {stat.done}/{stat.total}
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F1ECE2]">
                            <div
                              className="h-full rounded-full bg-[#F05A28]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Parte 2: Link estático de Zoom y Compartir por WhatsApp */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 rounded-3xl bg-[#131418] p-6 text-white shadow-xl space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#F05A28]">
                    SESIÓN DE ZOOM
                  </span>
                  <h3 className="text-base font-black mt-0.5">
                    Reunión diaria · Link estático
                  </h3>
                </div>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
                  ● Activo
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.06] p-3">
                <span className="truncate font-mono text-xs text-neutral-200">
                  {STATIC_ZOOM_URL}
                </span>
                <button
                  type="button"
                  onClick={() => copyText("zoom-url", STATIC_ZOOM_URL)}
                  className="shrink-0 rounded-xl bg-[#F05A28] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#E04D1B] cursor-pointer"
                >
                  {copiedFlag === "zoom-url" ? "Copiado" : "Copiar link"}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                  <span className="text-[10px] text-neutral-400 block">
                    ID de reunión
                  </span>
                  <span className="font-mono font-bold text-white">
                    810 3761 6585
                  </span>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                  <span className="text-[10px] text-neutral-400 block">
                    Entrada CR
                  </span>
                  <span className="font-mono font-bold text-white">
                    {formatTime12hCR(
                      activeShift === "morning"
                        ? config.morningEntryTime
                        : config.afternoonEntryTime
                    )}
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-3xl border border-[#EAE5DB] bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-black text-[#121316]">
                    Compartir por WhatsApp / Zoom
                  </h3>
                  <p className="text-xs text-[#6C707A]">
                    Mensaje oficial con enlace fijo de Zoom, código activo ({activeCode}) y horarios por país.
                  </p>
                </div>
              </div>

              <pre className="whitespace-pre-wrap rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 font-sans text-xs leading-relaxed text-neutral-800">
                {whatsappMessage}
              </pre>

              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    whatsappMessage
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 transition-colors"
                >
                  Compartir por WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => copyText("wa-msg", whatsappMessage)}
                  className="rounded-2xl border border-[#E5DFD5] bg-white px-4 py-2.5 text-xs font-bold text-[#121316] hover:border-[#F05A28] hover:text-[#F05A28] cursor-pointer"
                >
                  {copiedFlag === "wa-msg" ? "¡Mensaje copiado!" : "Copiar mensaje"}
                </button>
              </div>
            </div>
          </div>

          {/* Tabla en tiempo real de los registros de hoy */}
          <div className="rounded-3xl border border-[#EAE5DB] bg-white p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-400">
                REGISTROS EN TIEMPO REAL · HOY ({crClock.dateStr})
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: "todos" as const, label: "Todos" },
                  { id: "a_tiempo" as const, label: "A tiempo" },
                  { id: "tardia" as const, label: "Tardía" },
                  { id: "horario_especial" as const, label: "Horario especial" },
                  { id: "pendientes" as const, label: "Pendientes" },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setLiveFilter(f.id)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                      liveFilter === f.id
                        ? "bg-[#121316] text-white"
                        : "border border-[#EAE5DB] bg-[#FAF7F2] text-neutral-600 hover:text-[#121316]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#F1ECE2] text-[10px] font-extrabold uppercase tracking-wider text-neutral-400">
                  <tr>
                    <th className="py-3 pr-4">Colaborador</th>
                    <th className="py-3 pr-4">Departamento</th>
                    <th className="py-3 pr-4">Hora CR</th>
                    <th className="py-3 pr-4">Detalle / Razón</th>
                    <th className="py-3 text-right">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1ECE2]">
                  {liveRows.map(({ collab, rec }) => (
                    <tr key={collab.email} className="hover:bg-[#FAF7F2]/60">
                      <td className="py-3 pr-4">
                        <p className="font-bold text-[#121316]">{collab.name}</p>
                        <p className="text-[10px] text-neutral-500">
                          {collab.role === "lider" ? "Líder" : "Pasante"} ·{" "}
                          {collab.email}
                        </p>
                      </td>
                      <td className="py-3 pr-4 font-semibold text-neutral-700">
                        {collab.department}
                      </td>
                      <td className="py-3 pr-4 font-mono font-bold text-[#121316]">
                        {rec ? formatTime12hCR(rec.checkInTimeCR) : "—"}
                      </td>
                      <td className="py-3 pr-4 text-neutral-600 max-w-xs">
                        {rec
                          ? rec.specialSchedule
                            ? `Horario especial: ${rec.specialScheduleDetail || "Autorizado"}`
                            : rec.status === "tardia"
                            ? `${rec.lateReasonCategory || "Tardía"} (+${rec.delayMinutes}m): ${
                                rec.lateReasonDetail || ""
                              }`
                            : "Código validado"
                          : "Sin registro aún"}
                      </td>
                      <td className="py-3 text-right">
                        <span
                          className={`inline-block rounded-full px-2.5 py-1 text-[10px] font-bold ${
                            !rec
                              ? "bg-amber-100 text-amber-800"
                              : rec.status === "a_tiempo"
                              ? "bg-emerald-100 text-emerald-700"
                              : rec.status === "horario_especial"
                              ? "bg-purple-100 text-purple-700"
                              : "bg-orange-100 text-[#F05A28]"
                          }`}
                        >
                          {!rec
                            ? "Pendiente"
                            : rec.status === "a_tiempo"
                            ? "A tiempo"
                            : rec.status === "horario_especial"
                            ? "Horario especial"
                            : "Tardía"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: REPORTE COMPLETO DE TODOS + AUSENCIAS Y BUZÓN EN TIEMPO REAL */}
      {activeTab === "reporte" && (
        <div className="space-y-6">
          {/* Barra de filtros + Exportar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por nombre..."
                className="rounded-xl border border-[#E5DFD5] bg-white px-3.5 py-2 text-xs text-[#121316] outline-none focus:border-[#F05A28]"
              />
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="rounded-xl border border-[#E5DFD5] bg-white px-3 py-2 text-xs font-bold text-[#121316]"
              >
                <option value="Todos">Depto: Todos</option>
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as typeof statusFilter)
                }
                className="rounded-xl border border-[#E5DFD5] bg-white px-3 py-2 text-xs font-bold text-[#121316]"
              >
                <option value="todos">Estado: Todos</option>
                <option value="a_tiempo">A tiempo</option>
                <option value="tardia">Tardía</option>
                <option value="horario_especial">Horario especial</option>
                <option value="ausencia">Con ausencias</option>
              </select>
              <select
                value={roleFilter}
                onChange={(e) =>
                  setRoleFilter(e.target.value as typeof roleFilter)
                }
                className="rounded-xl border border-[#E5DFD5] bg-white px-3 py-2 text-xs font-bold text-[#121316]"
              >
                <option value="todos">Rol: Todos</option>
                <option value="pasante">Pasantes</option>
                <option value="lider">Líderes</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-[#E5DFD5] bg-white p-1">
                {(["hoy", "semana", "mes"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPeriodFilter(p)}
                    className={`rounded-lg px-3 py-1 text-xs font-bold capitalize cursor-pointer ${
                      periodFilter === p
                        ? "bg-[#121316] text-white"
                        : "text-neutral-600"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleExportCsv}
                className="rounded-xl border border-[#E5DFD5] bg-white px-3.5 py-2 text-xs font-bold text-[#121316] hover:border-[#F05A28] hover:text-[#F05A28] cursor-pointer"
              >
                Exportar Excel (CSV)
              </button>
            </div>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-3xl bg-[#F05A28] p-5 text-white shadow-md">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-orange-100">
                ASISTENCIA REGISTRADA
              </p>
              <p className="mt-2 text-3xl font-black">{avgAttendancePct}%</p>
            </div>
            <div className="rounded-3xl border border-[#EAE5DB] bg-white p-5 shadow-xs">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-400">
                TARDÍAS
              </p>
              <p className="mt-2 text-3xl font-black text-[#121316]">
                {totalTardies}
              </p>
            </div>
            <div className="rounded-3xl border border-[#EAE5DB] bg-white p-5 shadow-xs">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-400">
                AUSENCIAS REPORTADAS
              </p>
              <p className="mt-2 text-3xl font-black text-[#121316]">
                {absences.length}
              </p>
            </div>
            <div className="rounded-3xl border border-[#EAE5DB] bg-white p-5 shadow-xs">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-400">
                HORARIOS ESPECIALES
              </p>
              <p className="mt-2 text-3xl font-black text-[#121316]">
                {totalSpecial}
              </p>
            </div>
          </div>

          {/* Tabla de TODOS + Panel oscuro de detalle */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 rounded-3xl border border-[#EAE5DB] bg-white p-5 shadow-xs overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#F1ECE2] text-[10px] font-extrabold uppercase tracking-wider text-neutral-400">
                  <tr>
                    <th className="py-3 pr-3">Colaborador</th>
                    <th className="py-3 pr-3">Depto</th>
                    <th className="py-3 pr-3">A tiempo</th>
                    <th className="py-3 pr-3">Tardías</th>
                    <th className="py-3 pr-3">H. Especial</th>
                    <th className="py-3 text-right">Ausencias</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1ECE2]">
                  {reportCollaborators.map((row) => {
                    const isSel =
                      selectedCollabDetail?.collab.email === row.collab.email;
                    return (
                      <tr
                        key={row.collab.email}
                        onClick={() => setSelectedCollabEmail(row.collab.email)}
                        className={`cursor-pointer transition-colors ${
                          isSel ? "bg-[#FFF5EF]" : "hover:bg-[#FAF7F2]"
                        }`}
                      >
                        <td className="py-3 pr-3">
                          <p className="font-bold text-[#121316]">
                            {row.collab.name}
                          </p>
                          <p className="text-[10px] text-neutral-500">
                            {row.collab.role === "lider" ? "Líder" : "Pasante"}
                          </p>
                        </td>
                        <td className="py-3 pr-3 text-neutral-700 font-semibold">
                          {row.collab.department}
                        </td>
                        <td className="py-3 pr-3 font-mono font-bold text-emerald-700">
                          {row.onTimeCount}
                        </td>
                        <td className="py-3 pr-3">
                          <span
                            className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                              row.tardies > 0
                                ? "bg-orange-100 text-[#F05A28]"
                                : "bg-emerald-100 text-emerald-700"
                            }`}
                          >
                            {row.tardies}
                          </span>
                        </td>
                        <td className="py-3 pr-3 font-mono font-bold text-purple-700">
                          {row.specialCount}
                        </td>
                        <td className="py-3 text-right font-mono font-bold text-neutral-700">
                          {row.userAbsences.length}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="lg:col-span-4 rounded-3xl bg-[#131418] p-6 text-white shadow-xl space-y-4">
              {selectedCollabDetail ? (
                <>
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F05A28] text-sm font-black text-white">
                      {selectedCollabDetail.collab.name
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-white">
                        {selectedCollabDetail.collab.name}
                      </p>
                      <p className="truncate text-[11px] text-neutral-400">
                        {selectedCollabDetail.collab.department} ·{" "}
                        {selectedCollabDetail.collab.role === "lider"
                          ? "Líder"
                          : "Pasante"}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-2xl bg-white/[0.06] p-3">
                      <p className="text-[10px] text-neutral-400">A tiempo</p>
                      <p className="mt-1 text-lg font-black text-emerald-400">
                        {selectedCollabDetail.onTimeCount}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-white/[0.06] p-3">
                      <p className="text-[10px] text-neutral-400">Tardías</p>
                      <p className="mt-1 text-lg font-black text-[#F05A28]">
                        {selectedCollabDetail.tardies}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-white/[0.06] p-3">
                      <p className="text-[10px] text-neutral-400">Especial</p>
                      <p className="mt-1 text-lg font-black text-purple-300">
                        {selectedCollabDetail.specialCount}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-400">
                      HISTORIAL DE INGRESOS Y MOTIVOS
                    </p>
                    {selectedCollabDetail.userRecs.length === 0 ? (
                      <p className="text-xs text-neutral-400">
                        Sin registros de asistencia en este período.
                      </p>
                    ) : (
                      selectedCollabDetail.userRecs.map((rec) => (
                        <div
                          key={rec.id}
                          className="rounded-xl border border-white/10 bg-white/[0.04] p-3 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-white">
                              {rec.date} ·{" "}
                              {rec.shift === "morning" ? "Mañana" : "Tarde"}
                            </span>
                            <span className="font-mono text-[11px] text-emerald-400">
                              {formatTime12hCR(rec.checkInTimeCR)}
                            </span>
                          </div>
                          {rec.specialSchedule && (
                            <p className="text-[11px] text-purple-300">
                              Horario especial: {rec.specialScheduleDetail}
                            </p>
                          )}
                          {rec.status === "tardia" && (
                            <p className="text-[11px] text-[#F05A28]">
                              Tardía (+{rec.delayMinutes} min) ·{" "}
                              {rec.lateReasonCategory}: {rec.lateReasonDetail}
                            </p>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </>
              ) : (
                <p className="text-xs text-neutral-400">
                  Selecciona un colaborador para ver su detalle.
                </p>
              )}
            </div>
          </div>

          {/* Ausencias y Buzón de Quejas / Sugerencias en tiempo real */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="rounded-3xl border border-[#EAE5DB] bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-[#F1ECE2] pb-3">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#F05A28]">
                    EN TIEMPO REAL
                  </span>
                  <h3 className="text-base font-extrabold text-[#121316]">
                    Ausencias reportadas ({absences.length})
                  </h3>
                </div>
              </div>
              {absences.length === 0 ? (
                <p className="text-xs text-[#6C707A]">
                  No hay reportes de ausencia enviados todavía.
                </p>
              ) : (
                <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                  {absences.map((a) => (
                    <div
                      key={a.id}
                      className="rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2]/60 p-4 text-xs space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="rounded-full bg-[#121316] px-2.5 py-0.5 text-[10px] font-bold text-white">
                            {a.category}
                          </span>
                          <span className="font-bold text-[#121316]">
                            {a.userName}
                          </span>
                          <span className="text-neutral-500">
                            ({a.department})
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            AdminStateService.updateAbsenceStatus(
                              a.id,
                              a.status === "revisada" ? "pendiente" : "revisada"
                            )
                          }
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold cursor-pointer ${
                            a.status === "revisada"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {a.status === "revisada" ? "Revisada" : "Pendiente"}
                        </button>
                      </div>
                      <p className="text-[11px] font-semibold text-neutral-600">
                        Fecha: {a.date} ·{" "}
                        {a.shift === "morning"
                          ? "Mañana"
                          : a.shift === "afternoon"
                          ? "Tarde"
                          : "Día completo"}
                      </p>
                      <p className="text-xs text-[#121316]">{a.cause}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-3xl border border-[#EAE5DB] bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-[#F1ECE2] pb-3">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#F05A28]">
                    CONFIDENCIAL · CAPITAL HUMANO
                  </span>
                  <h3 className="text-base font-extrabold text-[#121316]">
                    Buzón de quejas, sugerencias y mejoras ({suggestions.length})
                  </h3>
                </div>
              </div>
              {suggestions.length === 0 ? (
                <p className="text-xs text-[#6C707A]">
                  No hay mensajes en el buzón todavía.
                </p>
              ) : (
                <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                  {suggestions.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2]/60 p-4 text-xs space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[#F05A28]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#F05A28]">
                            {s.type}
                          </span>
                          <span className="font-bold text-[#121316]">
                            {s.isAnonymous
                              ? "Anónimo"
                              : `${s.authorName || "Colaborador"} (${
                                  s.department || "General"
                                })`}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            AdminStateService.updateSuggestionStatus(
                              s.id,
                              s.status === "atendido" ? "en_revision" : "atendido"
                            )
                          }
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold cursor-pointer ${
                            s.status === "atendido"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-blue-100 text-blue-700"
                          }`}
                        >
                          {s.status === "atendido"
                            ? "Atendido"
                            : s.status === "en_revision"
                            ? "En revisión"
                            : "Nuevo"}
                        </button>
                      </div>
                      <p className="font-bold text-[#121316]">
                        {s.subject}{" "}
                        <span className="font-normal text-neutral-500">
                          · {s.topic}
                        </span>
                      </p>
                      <p className="text-xs text-[#4B5563] whitespace-pre-line">
                        {s.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* TAB 3: CONFIGURACIÓN EXCLUSIVA DEL LÍDER DE CAPITAL HUMANO (IMAGEN 5) */}
      {activeTab === "config" && canConfigureControl && (
        <form onSubmit={handleSaveConfig} className="space-y-6">
          {configNotice && (
            <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-800">
              <MaterialIcon name="check_circle" size={18} filled />
              <span>{configNotice}</span>
            </div>
          )}

          <div className="rounded-3xl border border-[#EAE5DB] bg-white p-6 shadow-xs space-y-6">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
                SESIONES DE CONTROL GLOBAL (APLICA A TODOS EN TIEMPO REAL)
              </span>
              <h2 className="mt-1 text-lg font-extrabold text-[#121316]">
                Horarios de Sesión de Control (Mañana y Tarde · Hora CR)
              </h2>
              <p className="text-xs text-[#6C707A]">
                Al guardar, la nueva hora se actualiza automáticamente en la Agenda y avisos de todos los pasantes y líderes.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#121316] mb-1">
                  Sesión de Control · Mañana (CR)
                </label>
                <input
                  type="time"
                  value={draftConfig.morningControlTime}
                  onChange={(e) => {
                    setDraftConfig({
                      ...draftConfig,
                      morningControlTime: e.target.value,
                    });
                    setConfigDirty(true);
                  }}
                  className="w-full rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] px-3 py-2.5 text-sm font-bold text-[#121316]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#121316] mb-1">
                  Sesión de Control · Tarde (CR)
                </label>
                <input
                  type="time"
                  value={draftConfig.afternoonControlTime}
                  onChange={(e) => {
                    setDraftConfig({
                      ...draftConfig,
                      afternoonControlTime: e.target.value,
                    });
                    setConfigDirty(true);
                  }}
                  className="w-full rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] px-3 py-2.5 text-sm font-bold text-[#121316]"
                />
              </div>
            </div>

            {/* Modificar sesión de control para un día específico */}
            <div className="rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2]/70 p-4 space-y-3">
              <p className="text-xs font-extrabold text-[#121316]">
                Cambiar sesión de control para un día específico del mes
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-neutral-500 mb-1">
                    Fecha
                  </label>
                  <input
                    type="date"
                    value={overrideDate}
                    onChange={(e) => setOverrideDate(e.target.value)}
                    className="w-full rounded-xl border border-[#E5DFD5] bg-white px-3 py-2 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-neutral-500 mb-1">
                    Mañana (CR)
                  </label>
                  <input
                    type="time"
                    value={overrideMorning}
                    onChange={(e) => setOverrideMorning(e.target.value)}
                    className="w-full rounded-xl border border-[#E5DFD5] bg-white px-3 py-2 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-neutral-500 mb-1">
                    Tarde (CR)
                  </label>
                  <input
                    type="time"
                    value={overrideAfternoon}
                    onChange={(e) => setOverrideAfternoon(e.target.value)}
                    className="w-full rounded-xl border border-[#E5DFD5] bg-white px-3 py-2 text-xs font-bold"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddDateOverride}
                  className="rounded-xl bg-[#121316] px-4 py-2 text-xs font-bold text-white hover:bg-[#F05A28] transition-colors cursor-pointer"
                >
                  + Aplicar al día
                </button>
              </div>

              {(draftConfig.controlDateOverrides || []).length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {draftConfig.controlDateOverrides.map((ov) => (
                    <span
                      key={ov.date}
                      className="inline-flex items-center gap-2 rounded-full border border-[#E5DFD5] bg-white px-3 py-1 text-xs font-bold text-[#121316]"
                    >
                      <span>
                        {ov.date}: {formatTime12hCR(ov.morningControlTime)} /{" "}
                        {formatTime12hCR(ov.afternoonControlTime)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveDateOverride(ov.date)}
                        className="text-red-500 hover:text-red-700 cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Reglas de ventana de entrada */}
            <div className="border-t border-[#F1ECE2] pt-5 space-y-4">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-400">
                VENTANA DEL CÓDIGO DE ENTRADA (HORA CR)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#121316] mb-1">
                    Entrada Mañana (CR)
                  </label>
                  <input
                    type="time"
                    value={draftConfig.morningEntryTime}
                    onChange={(e) => {
                      setDraftConfig({
                        ...draftConfig,
                        morningEntryTime: e.target.value,
                      });
                      setConfigDirty(true);
                    }}
                    className="w-full rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] px-3 py-2 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#121316] mb-1">
                    Entrada Tarde (CR)
                  </label>
                  <input
                    type="time"
                    value={draftConfig.afternoonEntryTime}
                    onChange={(e) => {
                      setDraftConfig({
                        ...draftConfig,
                        afternoonEntryTime: e.target.value,
                      });
                      setConfigDirty(true);
                    }}
                    className="w-full rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] px-3 py-2 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#121316] mb-1">
                    Minutos antes
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={60}
                    value={draftConfig.windowBeforeMinutes}
                    onChange={(e) => {
                      setDraftConfig({
                        ...draftConfig,
                        windowBeforeMinutes: Number(e.target.value) || 15,
                      });
                      setConfigDirty(true);
                    }}
                    className="w-full rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] px-3 py-2 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#121316] mb-1">
                    Minutos después
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={60}
                    value={draftConfig.windowAfterMinutes}
                    onChange={(e) => {
                      setDraftConfig({
                        ...draftConfig,
                        windowAfterMinutes: Number(e.target.value) || 15,
                      });
                      setConfigDirty(true);
                    }}
                    className="w-full rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] px-3 py-2 text-xs font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#121316] mb-2">
                  Días laborales
                </label>
                <div className="flex flex-wrap gap-2">
                  {WEEKDAY_BUTTONS.map((wb) => {
                    const active = draftConfig.workingDays.includes(wb.day);
                    return (
                      <button
                        key={wb.day}
                        type="button"
                        onClick={() => {
                          const next = active
                            ? draftConfig.workingDays.filter((d) => d !== wb.day)
                            : [...draftConfig.workingDays, wb.day];
                          setDraftConfig({ ...draftConfig, workingDays: next });
                          setConfigDirty(true);
                        }}
                        className={`flex h-9 w-9 items-center justify-center rounded-xl text-xs font-black transition-colors cursor-pointer ${
                          active
                            ? "bg-[#121316] text-white"
                            : "border border-[#EAE5DB] bg-[#FAF7F2] text-neutral-400"
                        }`}
                      >
                        {wb.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Excepciones / Festivos */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#121316]">
                  Excepciones (festivos)
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="date"
                    value={holidayDate}
                    onChange={(e) => setHolidayDate(e.target.value)}
                    className="rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] px-3 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Nombre del festivo"
                    value={holidayLabel}
                    onChange={(e) => setHolidayLabel(e.target.value)}
                    className="rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddHoliday}
                    className="rounded-xl bg-[#F05A28]/10 px-3 py-1.5 text-xs font-bold text-[#F05A28] hover:bg-[#F05A28] hover:text-white cursor-pointer"
                  >
                    + Agregar
                  </button>
                </div>
                {(draftConfig.holidays || []).length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {draftConfig.holidays.map((h) => (
                      <span
                        key={h.date}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DFD5] bg-[#FAF7F2] px-3 py-1 text-xs font-semibold"
                      >
                        {h.date} · {h.label}
                        <button
                          type="button"
                          onClick={() => {
                            setDraftConfig({
                              ...draftConfig,
                              holidays: draftConfig.holidays.filter(
                                (x) => x.date !== h.date
                              ),
                            });
                            setConfigDirty(true);
                          }}
                          className="text-red-500 cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="rounded-2xl bg-[#F05A28] px-6 py-3 text-xs font-bold text-white shadow-md hover:bg-[#E04D1B] transition-colors cursor-pointer"
              >
                Guardar configuración global
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
