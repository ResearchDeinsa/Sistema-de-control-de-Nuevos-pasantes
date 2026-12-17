"use client";

import React, { useEffect, useMemo, useState } from "react";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import {
  evaluateEntryWindow,
  formatTime12hCR,
  getControlSessionTimesForDate,
  getCostaRicaNow,
  getWeekdayFromDateStr,
  parseHHMM,
} from "@/src/lib/time/costaRicaTime";
import { AdminStateService } from "@/src/services/adminStateService";
import {
  INITIAL_ATTENDANCE_CONFIG,
  INITIAL_WEEKDAY_CONTROL_SCHEDULES,
  type AbsenceReport,
  type AttendanceConfig,
  type AttendanceDailyCode,
  type AttendanceRecord,
  type AttendanceShift,
  type ControlWeekdaySchedule,
  type LeaderUser,
  type PasanteUser,
  type SpecialScheduleGrant,
  type SuggestionMailboxItem,
} from "@/src/services/adminTypes";
import { SpecialScheduleControlTab } from "./SpecialScheduleControlTab";

const STATIC_ZOOM_URL = "https://us06web.zoom.us/j/81037616585";

const CR_FLAGS = "\u{1F1E8}\u{1F1F7} \u{1F1EC}\u{1F1F9} \u{1F1F8}\u{1F1FB} \u{1F1F2}\u{1F1FD}";
const PA_FLAGS = "\u{1F1F5}\u{1F1E6} \u{1F1E8}\u{1F1F4} \u{1F1F5}\u{1F1EA} \u{1F1EA}\u{1F1E8}";
const VE_FLAGS = "\u{1F1FB}\u{1F1EA}";
const AR_FLAGS = "\u{1F1E6}\u{1F1F7} \u{1F1E8}\u{1F1F1} \u{1F1FA}\u{1F1FE}";

function formatShiftedTime(hhmm: string, offsetHours: number): string {
  const { hour, minute } = parseHHMM(hhmm, 15, 50);
  const shifted24 = (hour + offsetHours + 24) % 24;
  const suffix = shifted24 >= 12 ? "pm" : "am";
  const h12 = shifted24 % 12 || 12;
  return `${h12}:${String(minute).padStart(2, "0")} ${suffix}`;
}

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

function AttachmentPreview({
  name,
  type,
  dataUrl,
}: {
  name?: string;
  type?: string;
  dataUrl?: string;
}) {
  if (!name && !dataUrl) return null;
  const displayName = name || "Archivo adjunto";
  const isImage = Boolean(
    dataUrl &&
      (type?.startsWith("image/") ||
        dataUrl.startsWith("data:image/") ||
        /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(displayName))
  );
  return (
    <div className="pt-1 space-y-2">
      {dataUrl && isImage && (
        <a
          href={dataUrl}
          target="_blank"
          rel="noreferrer"
          className="block max-w-[200px] overflow-hidden rounded-xl border border-[#E5DFD5] bg-white"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={dataUrl}
            alt={displayName}
            className="h-24 w-full object-cover"
          />
        </a>
      )}
      {dataUrl ? (
        <a
          href={dataUrl}
          download={displayName}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5DFD5] bg-white px-2.5 py-1 text-[11px] font-bold text-[#F05A28] hover:border-[#F05A28]"
        >
          <MaterialIcon name="description" size={13} />
          <span>Adjunto: {displayName}</span>
        </a>
      ) : (
        <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5DFD5] bg-white px-2.5 py-1 text-[11px] font-bold text-neutral-700">
          <MaterialIcon name="description" size={13} />
          <span>Adjunto: {displayName}</span>
        </span>
      )}
    </div>
  );
}

const WEEKDAY_BUTTONS = [
  { day: 1, key: "1", short: "Lun", label: "Lunes" },
  { day: 2, key: "2", short: "Mar", label: "Martes" },
  { day: 3, key: "3", short: "Mié", label: "Miércoles" },
  { day: 4, key: "4", short: "Jue", label: "Jueves" },
  { day: 5, key: "5", short: "Vie", label: "Viernes" },
];

const BIRTHDAY_PREFERENCE_LABELS: Record<
  "celebracion_empresa" | "saludo" | "sin_celebracion" | "dia_libre",
  string
> = {
  celebracion_empresa: "Celebración en la empresa",
  saludo: "Prefiere solo un saludo",
  sin_celebracion: "Prefiere no celebrar",
  dia_libre: "Tomar el día libre",
};

function parseDateParts(dateStr: string) {
  const [year, month, day] = dateStr.split("-").map(Number);
  return { year, month, day };
}

function toUtcDate(dateStr: string) {
  const { year, month, day } = parseDateParts(dateStr);
  return new Date(Date.UTC(year, month - 1, day));
}

function toDateStrUtc(date: Date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(
    2,
    "0"
  )}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

function normalizeAttendanceConfig(cfg: AttendanceConfig): AttendanceConfig {
  const baseMorning = cfg.morningControlTime || "10:50";
  const baseAfternoon = cfg.afternoonControlTime || "15:50";
  const weekdaySchedules: Record<string, ControlWeekdaySchedule> = {};
  for (const wb of WEEKDAY_BUTTONS) {
    const existing = cfg.controlWeekdaySchedules?.[wb.key];
    const fallback = INITIAL_WEEKDAY_CONTROL_SCHEDULES[wb.key];
    weekdaySchedules[wb.key] = {
      enabled: existing ? existing.enabled !== false : fallback.enabled,
      morningControlTime: existing?.morningControlTime || baseMorning,
      afternoonControlTime: existing?.afternoonControlTime || baseAfternoon,
    };
  }
  const cleanWorkingDays = (cfg.workingDays || [1, 2, 3, 4, 5]).filter(
    (d) => d >= 1 && d <= 5
  );
  return {
    ...INITIAL_ATTENDANCE_CONFIG,
    ...cfg,
    workingDays: cleanWorkingDays.length > 0 ? cleanWorkingDays : [1, 2, 3, 4, 5],
    controlWeekdaySchedules: weekdaySchedules,
  };
}

export function CapitalHumanoPanel({
  userEmail,
  userName,
  canConfigureControl,
}: CapitalHumanoPanelProps) {
  const [activeTab, setActiveTab] = useState<
    "codigo" | "reporte" | "especial" | "cumpleanos" | "config"
  >("codigo");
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
  const [specialSchedules, setSpecialSchedules] = useState<
    SpecialScheduleGrant[]
  >([]);
  const [pasantes, setPasantes] = useState<PasanteUser[]>([]);
  const [leaders, setLeaders] = useState<LeaderUser[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);

  // Filtros de código en vivo
  const [liveFilter, setLiveFilter] = useState<
    "todos" | "a_tiempo" | "tardia" | "horario_especial" | "pendientes"
  >("todos");
  const [copiedFlag, setCopiedFlag] = useState<string | null>(null);
  const [controlMsgShift, setControlMsgShift] = useState<AttendanceShift>(() => {
    const cr = getCostaRicaNow();
    return cr.hour >= 12 ? "afternoon" : "morning";
  });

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
  const [draftConfig, setDraftConfig] = useState<AttendanceConfig>(() =>
    normalizeAttendanceConfig(INITIAL_ATTENDANCE_CONFIG)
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
      const nextCfg = normalizeAttendanceConfig(
        AdminStateService.getAttendanceConfig()
      );
      setConfig(nextCfg);
      setCodes(AdminStateService.getAttendanceCodes());
      setRecords(AdminStateService.getAttendanceRecords());
      setAbsences(AdminStateService.getAbsences());
      setSuggestions(AdminStateService.getSuggestions());
      setSpecialSchedules(AdminStateService.getSpecialSchedules());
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
    for (const r of records) {
      const key = r.userEmail.toLowerCase();
      if (!key || key === "pasante@deinsaglobal.com" || map.has(key)) continue;
      map.set(key, {
        email: r.userEmail,
        name: r.userName || r.userEmail,
        role: r.userRole === "lider" ? "lider" : "pasante",
        department: r.department || "General",
      });
    }
    for (const a of absences) {
      const key = a.userEmail.toLowerCase();
      if (!key || key === "pasante@deinsaglobal.com" || map.has(key)) continue;
      map.set(key, {
        email: a.userEmail,
        name: a.userName || a.userEmail,
        role: a.userRole === "lider" ? "lider" : "pasante",
        department: a.department || "General",
      });
    }
    return Array.from(map.values());
  }, [absences, leaders, pasantes, records]);

  const activeCodeObj = useMemo(() => {
    return (
      codes.find(
        (c) => c.date === crClock.dateStr && c.shift === activeShift
      ) || null
    );
  }, [activeShift, codes, crClock.dateStr]);

  const birthdayWeek = useMemo(() => {
    const today = toUtcDate(crClock.dateStr);
    if (Number.isNaN(today.getTime())) return [];

    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today);
      date.setUTCDate(today.getUTCDate() + index);
      const monthDay = `${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(
        date.getUTCDate()
      ).padStart(2, "0")}`;
      const birthdays = pasantes
        .filter((pasante) => {
          const birthDate = pasante.birthdayProfile?.birthDate;
          if (!birthDate) return false;
          const parts = parseDateParts(birthDate);
          return `${String(parts.month).padStart(2, "0")}-${String(
            parts.day
          ).padStart(2, "0")}` === monthDay;
        })
        .map((pasante) => ({
          name: pasante.birthdayProfile?.fullName || pasante.name,
          department:
            pasante.birthdayProfile?.department ||
            (pasante.department !== "Sin asignar" ? pasante.department : "General"),
          preference:
            pasante.birthdayProfile?.celebrationPreference ||
            "celebracion_empresa",
        }));

      return {
        date,
        dateStr: toDateStrUtc(date),
        birthdays,
      };
    });
  }, [crClock.dateStr, pasantes]);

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
    "https://sistema-de-control-de-nuevos-pasant.vercel.app/login";

  const whatsappMessage = useMemo(() => {
    const entryBase =
      activeShift === "morning"
        ? config.morningEntryTime
        : config.afternoonEntryTime;
    const greeting =
      activeShift === "morning"
        ? "Buenos días, estimados Project Managers:"
        : "Buenas tardes, estimados Project Managers:";

    return [
      greeting,
      "Comparto los datos de acceso para nuestra sesión de hoy:",
      "",
      `\u{1F517} Enlace de ingreso (Zoom): ${STATIC_ZOOM_URL}`,
      `\u{1F511} Código de asistencia: ${activeCode}`,
      `\u{1F4BB} Enlace de plataforma (iniciar sesión): ${platformLoginLink}`,
      "",
      "Horarios por país:",
      `>> ${formatShiftedTime(entryBase, 0)} CR | ${CR_FLAGS}`,
      `>> ${formatShiftedTime(entryBase, 1)} PA | ${PA_FLAGS}`,
      `>> ${formatShiftedTime(entryBase, 2)} VEN | ${VE_FLAGS}`,
      `>> ${formatShiftedTime(entryBase, 3)} ARG | ${AR_FLAGS}`,
      "",
      "Les agradecemos conectarse con unos minutos de anticipación para iniciar puntualmente.",
      "\u{1F4CC} Instrucciones:",
      "1. Entra al enlace de la plataforma e inicia sesión con tu correo y contraseña.",
      '2. Ve a la sección de "Asistencia" e ingresa el código del día.',
      '3. En caso de presentar algún inconveniente y no poder asistir, inicia sesión en la plataforma, ve a la sección de "Ausencias y buzón" y marca tu ausencia indicando el motivo.',
    ].join("\n");
  }, [
    activeCode,
    activeShift,
    config.afternoonEntryTime,
    config.morningEntryTime,
    platformLoginLink,
  ]);

  const todayControlTimes = useMemo(
    () => getControlSessionTimesForDate(crClock.dateStr, config),
    [config, crClock.dateStr]
  );

  const controlSessionWhatsappMessage = useMemo(() => {
    const controlBase =
      controlMsgShift === "morning"
        ? todayControlTimes.morningControlTime
        : todayControlTimes.afternoonControlTime;

    if (controlMsgShift === "morning") {
      return [
        `Buen día Project Managers. \u{2600}\u{FE0F}`,
        `\u{1F449} Les recuerdo que nuestra sesión de control está programada para hoy en la Sala de Sesiones de Control en los siguientes horarios:`,
        "",
        `>> ${formatShiftedTime(controlBase, 0)} CR | ${CR_FLAGS}`,
        `>> ${formatShiftedTime(controlBase, 1)} EC | ${PA_FLAGS}`,
        `>> ${formatShiftedTime(controlBase, 2)} VEN | ${VE_FLAGS}`,
        `>> ${formatShiftedTime(controlBase, 3)} ARG | ${AR_FLAGS}`,
      ].join("\n");
    }

    return [
      "Buenas tardes equipo,",
      "",
      `\u{1F449} Les recuerdo que nuestra sesión de control está programada para hoy en la Sala de Sesiones de Control en los siguientes horarios:`,
      "",
      `>> ${formatShiftedTime(controlBase, 0)} CR | ${CR_FLAGS}`,
      `>> ${formatShiftedTime(controlBase, 1)} PA | ${PA_FLAGS}`,
      `>> ${formatShiftedTime(controlBase, 2)} VEN | ${VE_FLAGS}`,
      `>> ${formatShiftedTime(controlBase, 3)} ARG | ${AR_FLAGS}`,
    ].join("\n");
  }, [
    controlMsgShift,
    todayControlTimes.afternoonControlTime,
    todayControlTimes.morningControlTime,
  ]);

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

  function commitConfig(nextCfg: AttendanceConfig, message: string) {
    const normalized = normalizeAttendanceConfig({
      ...nextCfg,
      updatedBy: userName || userEmail,
    });
    setDraftConfig(normalized);
    setConfig(normalized);
    AdminStateService.updateAttendanceConfig(normalized);
    setConfigDirty(false);
    setConfigNotice(message);
    window.setTimeout(() => setConfigNotice(null), 3800);
  }

  function handleSaveConfig(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const todayKey = String(getWeekdayFromDateStr(crClock.dateStr));
    const todaySched = draftConfig.controlWeekdaySchedules?.[todayKey];
    commitConfig(
      {
        ...draftConfig,
        morningControlTime:
          todaySched?.morningControlTime || draftConfig.morningControlTime,
        afternoonControlTime:
          todaySched?.afternoonControlTime || draftConfig.afternoonControlTime,
      },
      "Configuración de Sesión de Control (Lun–Vie) aplicada en tiempo real para todos."
    );
  }

  function handleUpdateWeekdayControl(
    dayKey: string,
    patch: Partial<ControlWeekdaySchedule>,
    saveImmediately = false
  ) {
    const current = draftConfig.controlWeekdaySchedules?.[dayKey] || {
      enabled: true,
      morningControlTime: draftConfig.morningControlTime || "10:50",
      afternoonControlTime: draftConfig.afternoonControlTime || "15:50",
    };
    const nextSchedules = {
      ...(draftConfig.controlWeekdaySchedules || {}),
      [dayKey]: { ...current, ...patch },
    };
    const nextCfg: AttendanceConfig = {
      ...draftConfig,
      controlWeekdaySchedules: nextSchedules,
    };
    if (saveImmediately) {
      commitConfig(
        nextCfg,
        "Horario actualizado y sincronizado en tiempo real con todos."
      );
    } else {
      setDraftConfig(nextCfg);
      setConfigDirty(true);
    }
  }

  function handleCopyDayToAllWeekdays(dayKey: string) {
    const source = draftConfig.controlWeekdaySchedules?.[dayKey];
    if (!source) return;
    const nextSchedules: Record<string, ControlWeekdaySchedule> = {};
    for (const wb of WEEKDAY_BUTTONS) {
      nextSchedules[wb.key] = { ...source };
    }
    commitConfig(
      {
        ...draftConfig,
        morningControlTime: source.morningControlTime,
        afternoonControlTime: source.afternoonControlTime,
        controlWeekdaySchedules: nextSchedules,
      },
      "Horario copiado de Lunes a Viernes y sincronizado en tiempo real."
    );
  }

  function handleAddDateOverride() {
    if (!overrideDate) return;
    const dow = getWeekdayFromDateStr(overrideDate);
    if (dow === 0 || dow === 6) {
      setConfigNotice(
        "Sábados y Domingos están deshabilitados. Elige una fecha entre Lunes y Viernes."
      );
      window.setTimeout(() => setConfigNotice(null), 4000);
      return;
    }
    const filtered = (draftConfig.controlDateOverrides || []).filter(
      (o) => o.date !== overrideDate
    );
    commitConfig(
      {
        ...draftConfig,
        controlDateOverrides: [
          ...filtered,
          {
            date: overrideDate,
            morningControlTime: overrideMorning,
            afternoonControlTime: overrideAfternoon,
          },
        ],
      },
      `Horario especial para ${overrideDate} aplicado en tiempo real.`
    );
  }

  function handleRemoveDateOverride(date: string) {
    commitConfig(
      {
        ...draftConfig,
        controlDateOverrides: (draftConfig.controlDateOverrides || []).filter(
          (o) => o.date !== date
        ),
      },
      `Excepción de fecha ${date} eliminada.`
    );
  }

  function handleAddHoliday() {
    if (!holidayDate || !holidayLabel.trim()) return;
    commitConfig(
      {
        ...draftConfig,
        holidays: [
          ...(draftConfig.holidays || []).filter((h) => h.date !== holidayDate),
          { date: holidayDate, label: holidayLabel.trim() },
        ],
      },
      "Festivo guardado en tiempo real."
    );
    setHolidayDate("");
    setHolidayLabel("");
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
              : activeTab === "especial"
              ? "Horario especial y Permisos para todos"
              : activeTab === "cumpleanos"
              ? "Cumpleaños de la semana"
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
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              activeTab === "reporte"
                ? "bg-[#F05A28] text-white shadow-sm"
                : "text-neutral-600 hover:bg-[#FAF7F2] hover:text-[#121316]"
            }`}
          >
            <span>Reporte y Buzón</span>
            {records.length + absences.length + suggestions.length > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-black ${
                  activeTab === "reporte"
                    ? "bg-white/20 text-white"
                    : "bg-[#F05A28]/15 text-[#F05A28]"
                }`}
              >
                {records.length + absences.length + suggestions.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("especial")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              activeTab === "especial"
                ? "bg-violet-600 text-white shadow-sm"
                : "text-neutral-600 hover:bg-[#FAF7F2] hover:text-[#121316]"
            }`}
          >
            <span>Horario especial</span>
            {specialSchedules.filter((g) => g.active).length > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-black ${
                  activeTab === "especial"
                    ? "bg-white/20 text-white"
                    : "bg-violet-100 text-violet-700"
                }`}
              >
                {specialSchedules.filter((g) => g.active).length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("cumpleanos")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              activeTab === "cumpleanos"
                ? "bg-[#F05A28] text-white shadow-sm"
                : "text-neutral-600 hover:bg-[#FAF7F2] hover:text-[#121316]"
            }`}
          >
            Cumpleaños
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

      {activeTab === "cumpleanos" && (
        <section className="rounded-3xl border border-[#EAE5DB] bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-2 border-b border-[#F1EDE5] pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-[#121316]">
                Próximos siete días
              </h2>
              <p className="mt-1 text-xs text-[#6C707A]">
                Desde hoy · Próximos siete días
              </p>
            </div>
            {birthdayWeek.length > 0 && (
              <span className="text-xs font-bold text-[#6C707A]">
                {birthdayWeek[0].date.toLocaleDateString("es-CR", {
                  day: "numeric",
                  month: "short",
                  timeZone: "UTC",
                })}{" "}
                –{" "}
                {birthdayWeek[6].date.toLocaleDateString("es-CR", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  timeZone: "UTC",
                })}
              </span>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-7">
            {birthdayWeek.map((day) => {
              const weekday = day.date.toLocaleDateString("es-CR", {
                weekday: "short",
                timeZone: "UTC",
              });
              const isToday = day.dateStr === crClock.dateStr;
              return (
                <div
                  key={day.dateStr}
                  className={`flex min-h-[220px] flex-col rounded-2xl border p-3 ${
                    isToday
                      ? "border-[#121316] bg-[#FAF7F2]"
                      : "border-[#EAE5DB] bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-500">
                      {weekday}
                    </span>
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-xl text-sm font-extrabold ${
                        isToday
                          ? "bg-[#F05A28] text-white"
                          : "bg-[#F3EFE7] text-[#121316]"
                      }`}
                    >
                      {day.date.getUTCDate()}
                    </span>
                  </div>

                  <div className="mt-3 space-y-2">
                    {day.birthdays.length === 0 ? (
                      <p className="text-[11px] leading-5 text-neutral-400">
                        Sin cumpleaños
                      </p>
                    ) : (
                      day.birthdays.map((birthday) => (
                        <div
                          key={`${day.dateStr}-${birthday.name}`}
                          className="rounded-xl border border-[#F05A28]/20 bg-[#FFF8F4] p-3"
                        >
                          <div className="flex items-start gap-2">
                            <MaterialIcon
                              name="celebration"
                              size={18}
                              className="mt-0.5 shrink-0 text-[#F05A28]"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold text-[#121316]">
                                {birthday.name} ({birthday.department})
                              </p>
                              <p className="mt-1 text-[11px] leading-4 text-[#77756F]">
                                {BIRTHDAY_PREFERENCE_LABELS[birthday.preference]}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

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
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-7 h-full rounded-3xl bg-[#131418] p-6 text-white shadow-xl flex flex-col justify-between space-y-5">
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

            <div className="lg:col-span-5 flex flex-col gap-4 h-full">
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

              <div className="flex-1 rounded-3xl border border-[#EAE5DB] bg-white p-5 shadow-xs flex flex-col justify-between gap-3">
                <div className="space-y-3">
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
                <p className="border-t border-[#F1ECE2] pt-2.5 text-[11px] text-[#6C707A]">
                  Total de colaboradores activos:{" "}
                  <strong className="text-[#121316]">{allCollaborators.length}</strong>
                </p>
              </div>
            </div>
          </div>

          {/* Parte 2: Link estático Zoom + Sesión de Control (Izquierda) y Compartir Asistencia (Derecha) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-6 flex flex-col gap-4 h-full">
              <div className="rounded-3xl bg-[#131418] p-5 text-white shadow-xl space-y-3.5">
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

              {/* Card Sesión de Control (Mañana / Tarde) para WhatsApp */}
              <div className="flex-1 rounded-3xl border border-[#EAE5DB] bg-white p-5 shadow-xs flex flex-col justify-between gap-3.5">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#F05A28]">
                        SESIÓN DE CONTROL · SALA
                      </span>
                      <h3 className="text-sm font-black text-[#121316]">
                        Recordatorio por país (WhatsApp)
                      </h3>
                    </div>

                    <div className="inline-flex rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] p-0.5 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setControlMsgShift("morning")}
                        className={`rounded-lg px-2.5 py-1 transition-colors cursor-pointer ${
                          controlMsgShift === "morning"
                            ? "bg-[#121316] text-white"
                            : "text-neutral-600 hover:text-[#121316]"
                        }`}
                      >
                        Mañana ({formatShiftedTime(todayControlTimes.morningControlTime, 0)})
                      </button>
                      <button
                        type="button"
                        onClick={() => setControlMsgShift("afternoon")}
                        className={`rounded-lg px-2.5 py-1 transition-colors cursor-pointer ${
                          controlMsgShift === "afternoon"
                            ? "bg-[#121316] text-white"
                            : "text-neutral-600 hover:text-[#121316]"
                        }`}
                      >
                        Tarde ({formatShiftedTime(todayControlTimes.afternoonControlTime, 0)})
                      </button>
                    </div>
                  </div>

                  <pre className="whitespace-pre-wrap rounded-2xl border border-[#F05A28]/20 bg-[#FFF8F4] p-3.5 font-sans text-xs leading-relaxed text-[#121316]">
                    {controlSessionWhatsappMessage}
                  </pre>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <a
                    href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                      controlSessionWhatsappMessage
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition-colors"
                  >
                    Compartir por WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      copyText("control-msg", controlSessionWhatsappMessage)
                    }
                    className="rounded-xl border border-[#E5DFD5] bg-white px-3.5 py-2 text-xs font-bold text-[#121316] hover:border-[#F05A28] hover:text-[#F05A28] cursor-pointer"
                  >
                    {copiedFlag === "control-msg"
                      ? "¡Aviso copiado!"
                      : "Copiar aviso"}
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 h-full rounded-3xl border border-[#EAE5DB] bg-white p-6 shadow-xs flex flex-col justify-between gap-4">
              <div className="space-y-4 flex-1 flex flex-col">
                <div>
                  <h3 className="text-base font-black text-[#121316]">
                    Compartir por WhatsApp / Zoom
                  </h3>
                  <p className="text-xs text-[#6C707A]">
                    Mensaje oficial con enlace fijo de Zoom, código activo ({activeCode}) y horarios por país.
                  </p>
                </div>

                <pre className="flex-1 whitespace-pre-wrap rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 font-sans text-xs leading-relaxed text-neutral-800">
                  {whatsappMessage}
                </pre>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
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

          {/* Tabla completa de TODOS (ancho completo, tipografía más grande y paleta sobria) */}
          <section className="rounded-3xl border border-[#EAE5DB] bg-white p-6 sm:p-7 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1ECE2] pb-3.5">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#6C707A]">
                  REPORTE GENERAL
                </span>
                <h3 className="mt-0.5 text-base font-extrabold text-[#121316]">
                  Asistencia por colaborador
                </h3>
              </div>
              <span className="rounded-full border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-1 text-xs font-bold text-[#6C707A]">
                {reportCollaborators.length}{" "}
                {reportCollaborators.length === 1 ? "colaborador" : "colaboradores"}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="border-b border-[#EAE5DB] text-[11px] font-extrabold uppercase tracking-wider text-[#6C707A]">
                  <tr>
                    <th className="py-3.5 pr-4">Colaborador</th>
                    <th className="py-3.5 px-4">Departamento</th>
                    <th className="py-3.5 px-4 text-center">A tiempo</th>
                    <th className="py-3.5 px-4 text-center">Tardías</th>
                    <th className="py-3.5 px-4 text-center">H. Especial</th>
                    <th className="py-3.5 px-4 text-center">Ausencias</th>
                    <th className="py-3.5 pl-4 text-right">Historial</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1ECE2]">
                  {reportCollaborators.map((row) => {
                    const isExpanded =
                      selectedCollabEmail?.toLowerCase() ===
                      row.collab.email.toLowerCase();
                    return (
                      <React.Fragment key={row.collab.email}>
                        <tr
                          onClick={() =>
                            setSelectedCollabEmail(
                              isExpanded ? null : row.collab.email
                            )
                          }
                          className={`cursor-pointer transition-colors ${
                            isExpanded ? "bg-[#FAF7F2]" : "hover:bg-[#FAF7F2]/70"
                          }`}
                        >
                          <td className="py-4 pr-4">
                            <div className="flex items-center gap-3">
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] text-xs font-extrabold text-[#121316]">
                                {row.collab.name.slice(0, 2).toUpperCase()}
                              </span>
                              <div>
                                <p className="text-sm font-bold text-[#121316]">
                                  {row.collab.name}
                                </p>
                                <p className="text-xs text-[#6C707A]">
                                  {row.collab.role === "lider" ? "Líder" : "Pasante"}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-4 text-xs sm:text-sm font-semibold text-[#374151]">
                            {row.collab.department}
                          </td>
                          <td className="py-4 px-4 text-center font-mono text-sm font-bold text-[#121316]">
                            <span
                              className={
                                row.onTimeCount === 0
                                  ? "text-neutral-400"
                                  : "text-[#121316]"
                              }
                            >
                              {row.onTimeCount}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-center font-mono text-sm font-bold">
                            <span
                              className={
                                row.tardies > 0
                                  ? "inline-flex min-w-[28px] items-center justify-center rounded-full border border-[#F05A28]/35 bg-[#FFF5EF] px-2.5 py-0.5 text-xs font-extrabold text-[#F05A28]"
                                  : "text-neutral-400"
                              }
                            >
                              {row.tardies}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-center font-mono text-sm font-bold">
                            <span
                              className={
                                row.specialCount === 0
                                  ? "text-neutral-400"
                                  : "text-[#121316]"
                              }
                            >
                              {row.specialCount}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-center font-mono text-sm font-bold">
                            <span
                              className={
                                row.userAbsences.length === 0
                                  ? "text-neutral-400"
                                  : "text-[#121316]"
                              }
                            >
                              {row.userAbsences.length}
                            </span>
                          </td>
                          <td className="py-4 pl-4 text-right">
                            <span className="inline-flex items-center gap-1 rounded-xl border border-[#EAE5DB] bg-white px-2.5 py-1 text-[11px] font-bold text-[#6C707A]">
                              <span>{row.userRecs.length} reg.</span>
                              <MaterialIcon
                                name={isExpanded ? "expand_less" : "expand_more"}
                                size={15}
                              />
                            </span>
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="bg-[#FAF7F2]/80">
                            <td colSpan={7} className="px-4 py-4">
                              <div className="rounded-2xl border border-[#EAE5DB] bg-white p-4 space-y-2.5">
                                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6C707A]">
                                  Historial de ingresos y motivos · {row.collab.name}
                                </p>
                                {row.userRecs.length === 0 ? (
                                  <p className="text-xs text-[#6C707A]">
                                    Sin registros de asistencia en este período.
                                  </p>
                                ) : (
                                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                                    {row.userRecs.map((rec) => (
                                      <div
                                        key={rec.id}
                                        className="rounded-xl border border-[#EAE5DB] bg-[#FAF7F2]/60 p-3 text-xs space-y-1"
                                      >
                                        <div className="flex items-center justify-between gap-2">
                                          <span className="font-bold text-[#121316]">
                                            {rec.date} ·{" "}
                                            {rec.shift === "morning"
                                              ? "Mañana"
                                              : "Tarde"}
                                          </span>
                                          <span className="font-mono font-bold text-[#121316]">
                                            {formatTime12hCR(rec.checkInTimeCR)}
                                          </span>
                                        </div>
                                        {rec.specialSchedule && (
                                          <p className="text-[11px] text-[#4B5563]">
                                            Horario especial:{" "}
                                            {rec.specialScheduleDetail}
                                          </p>
                                        )}
                                        {rec.status === "tardia" && (
                                          <p className="text-[11px] text-[#F05A28] font-semibold">
                                            Tardía (+{rec.delayMinutes} min) ·{" "}
                                            {rec.lateReasonCategory}:{" "}
                                            {rec.lateReasonDetail}
                                          </p>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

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
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[#121316] px-2.5 py-0.5 text-[10px] font-bold text-white">
                            {a.category}
                          </span>
                          {a.collaboratorId && (
                            <span className="rounded-full border border-[#E5DFD5] bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-[#121316]">
                              ID: {a.collaboratorId}
                            </span>
                          )}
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
                        Fecha: {a.date || "Sin especificar"} ·{" "}
                        {a.shift === "morning"
                          ? "Mañana"
                          : a.shift === "afternoon"
                          ? "Tarde"
                          : a.shift === "full_day"
                          ? "Día completo"
                          : "Jornada opcional"}
                      </p>
                      <p className="text-xs text-[#121316]">{a.cause}</p>
                      <AttachmentPreview
                        name={a.attachmentName}
                        type={a.attachmentType}
                        dataUrl={a.attachmentDataUrl}
                      />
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
                          {!s.isAnonymous && s.collaboratorId && (
                            <span className="rounded-full border border-[#E5DFD5] bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-[#121316]">
                              ID: {s.collaboratorId}
                            </span>
                          )}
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
                      <AttachmentPreview
                        name={s.attachmentName}
                        type={s.attachmentType}
                        dataUrl={s.attachmentDataUrl}
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* TAB 3: HORARIO ESPECIAL Y PERMISOS PARA TODOS */}
      {activeTab === "especial" && (
        <SpecialScheduleControlTab
          userEmail={userEmail}
          userName={userName}
          collaborators={allCollaborators}
          grants={specialSchedules}
          canConfigure={canConfigureControl}
        />
      )}

      {/* TAB 4: CONFIGURACIÓN EXCLUSIVA DEL LÍDER DE CAPITAL HUMANO */}
      {activeTab === "config" && canConfigureControl && (
        <form onSubmit={handleSaveConfig} className="space-y-6">
          {configNotice && (
            <div
              role="status"
              aria-live="polite"
              className="fixed top-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-2xl border border-emerald-500/40 bg-[#131418]/95 px-4 py-3 text-xs font-bold text-white shadow-2xl backdrop-blur-md"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
                <MaterialIcon name="check_circle" size={18} filled />
              </span>
              <span className="flex-1 leading-snug">{configNotice}</span>
              <button
                type="button"
                onClick={() => setConfigNotice(null)}
                aria-label="Cerrar notificación"
                className="rounded-lg p-1 text-neutral-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <MaterialIcon name="close" size={14} />
              </button>
            </div>
          )}

          {/* CARD 1: Programación semanal de Sesión de Control (Lunes a Viernes únicamente) */}
          <div className="rounded-3xl border border-[#EAE5DB] bg-white p-6 shadow-xs space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F1ECE2] pb-4">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-[#F05A28]/25 bg-[#FFF5EF] px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#F05A28]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F05A28] animate-pulse" />
                  <span>EN TIEMPO REAL · LUNES A VIERNES</span>
                </div>
                <h2 className="mt-1.5 text-lg font-extrabold text-[#121316]">
                  Horarios de Sesión de Control por día (Hora CR)
                </h2>
                <p className="text-xs text-[#6C707A]">
                  Personaliza la hora de la mañana y de la tarde para cada día entre semana. Sábados y domingos están desactivados.
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleSaveConfig()}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#F05A28] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#E04D1B] transition-colors cursor-pointer"
              >
                <MaterialIcon name="sync" size={15} />
                <span>Aplicar en tiempo real</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {WEEKDAY_BUTTONS.map((wb) => {
                const sched = draftConfig.controlWeekdaySchedules?.[wb.key] || {
                  enabled: true,
                  morningControlTime: draftConfig.morningControlTime || "10:50",
                  afternoonControlTime: draftConfig.afternoonControlTime || "15:50",
                };
                const isTodayCR = getWeekdayFromDateStr(crClock.dateStr) === wb.day;

                return (
                  <div
                    key={wb.key}
                    className={`rounded-2xl border p-4 transition-colors grid grid-cols-1 lg:grid-cols-12 gap-3 items-center ${
                      !sched.enabled
                        ? "border-[#EAE5DB] bg-neutral-50/80 opacity-75"
                        : isTodayCR
                        ? "border-[#F05A28]/45 bg-[#FFF8F4]"
                        : "border-[#EAE5DB] bg-[#FAF7F2]/60"
                    }`}
                  >
                    <div className="lg:col-span-3 flex items-center justify-between lg:justify-start gap-2.5">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-black ${
                            isTodayCR
                              ? "bg-[#F05A28] text-white"
                              : "bg-[#131418] text-white"
                          }`}
                        >
                          {wb.short}
                        </span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-extrabold text-[#121316]">
                              {wb.label}
                            </span>
                            {isTodayCR && (
                              <span className="rounded-full bg-[#F05A28]/15 px-2 py-0.5 text-[9px] font-extrabold text-[#F05A28]">
                                HOY
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-[#6C707A]">
                            {sched.enabled
                              ? `${formatTime12hCR(sched.morningControlTime)} · ${formatTime12hCR(sched.afternoonControlTime)}`
                              : "Sin sesión de control"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="lg:col-span-3">
                      <label className="block text-[10px] font-extrabold uppercase tracking-wider text-neutral-500 mb-1">
                        Mañana (CR)
                      </label>
                      <input
                        type="time"
                        disabled={!sched.enabled}
                        value={sched.morningControlTime}
                        onChange={(e) =>
                          handleUpdateWeekdayControl(wb.key, {
                            morningControlTime: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-[#E5DFD5] bg-white px-3 py-2 text-xs font-bold text-[#121316] disabled:bg-neutral-100 disabled:text-neutral-400"
                      />
                    </div>

                    <div className="lg:col-span-3">
                      <label className="block text-[10px] font-extrabold uppercase tracking-wider text-neutral-500 mb-1">
                        Tarde (CR)
                      </label>
                      <input
                        type="time"
                        disabled={!sched.enabled}
                        value={sched.afternoonControlTime}
                        onChange={(e) =>
                          handleUpdateWeekdayControl(wb.key, {
                            afternoonControlTime: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-[#E5DFD5] bg-white px-3 py-2 text-xs font-bold text-[#121316] disabled:bg-neutral-100 disabled:text-neutral-400"
                      />
                    </div>

                    <div className="lg:col-span-3 flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateWeekdayControl(
                            wb.key,
                            { enabled: !sched.enabled },
                            true
                          )
                        }
                        className={`rounded-xl px-3 py-2 text-[11px] font-bold transition-colors cursor-pointer ${
                          sched.enabled
                            ? "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "border border-[#E5DFD5] bg-white text-neutral-600 hover:border-[#121316]"
                        }`}
                      >
                        {sched.enabled ? "Activa" : "Inactiva"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyDayToAllWeekdays(wb.key)}
                        title="Copiar este horario de Lunes a Viernes"
                        className="rounded-xl border border-[#E5DFD5] bg-white px-3 py-2 text-[11px] font-bold text-[#121316] hover:border-[#F05A28] hover:text-[#F05A28] transition-colors cursor-pointer"
                      >
                        Copiar a L–V
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Cambio puntual para una fecha específica del mes */}
            <div className="rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2]/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-[#121316]">
                  Excepción por fecha específica del mes (prioridad sobre el día de semana)
                </p>
                <span className="text-[11px] text-[#6C707A]">
                  Solo fechas de Lunes a Viernes
                </span>
              </div>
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
                  className="rounded-xl bg-[#131418] px-4 py-2 text-xs font-bold text-white hover:bg-[#F05A28] transition-colors cursor-pointer"
                >
                  + Aplicar fecha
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
          </div>

          {/* CARD 2: Ventana del código de entrada y días laborales (Lunes a Viernes únicamente) */}
          <div className="rounded-3xl border border-[#EAE5DB] bg-white p-6 shadow-xs space-y-5">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-400">
                VENTANA DEL CÓDIGO DE ENTRADA (HORA CR)
              </p>
              <h3 className="mt-0.5 text-base font-extrabold text-[#121316]">
                Horarios de entrada, días hábiles y festivos
              </h3>
            </div>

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
                Días laborales activos (Lunes a Viernes)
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
                        setDraftConfig({
                          ...draftConfig,
                          workingDays: next.filter((d) => d >= 1 && d <= 5),
                        });
                        setConfigDirty(true);
                      }}
                      className={`rounded-xl px-4 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                        active
                          ? "bg-[#131418] text-white"
                          : "border border-[#EAE5DB] bg-[#FAF7F2] text-neutral-500"
                      }`}
                    >
                      {wb.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Excepciones / Festivos */}
            <div className="space-y-2 border-t border-[#F1ECE2] pt-4">
              <label className="block text-xs font-bold text-[#121316]">
                Excepciones / Días festivos (sin sesión ni registro)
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
                        onClick={() =>
                          commitConfig(
                            {
                              ...draftConfig,
                              holidays: draftConfig.holidays.filter(
                                (x) => x.date !== h.date
                              ),
                            },
                            "Festivo eliminado."
                          )
                        }
                        className="text-red-500 cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F1ECE2] pt-4">
              {configDirty ? (
                <span className="text-xs font-bold text-[#F05A28]">
                  Tienes cambios pendientes — presiona Guardar configuración global.
                </span>
              ) : (
                <span className="text-xs text-[#6C707A]">
                  Sincronizado en tiempo real con todos los usuarios.
                </span>
              )}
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
