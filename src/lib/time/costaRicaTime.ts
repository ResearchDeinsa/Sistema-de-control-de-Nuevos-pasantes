import {
  INITIAL_ATTENDANCE_CONFIG,
  type AttendanceConfig,
  type AttendanceShift,
} from "@/src/services/adminTypes";

export const COSTA_RICA_TIMEZONE = "America/Costa_Rica";

export interface CostaRicaNow {
  dateStr: string;
  year: number;
  month: number; // 0-11
  day: number;
  hour: number; // 0-23
  minute: number;
  second: number;
  totalMinutes: number;
  hhmm: string;
  formattedClock: string;
  formattedDate: string;
}

export interface ControlSessionConfig {
  id: "morning" | "afternoon";
  periodLabel: string;
  title: string;
  hour: number;
  minute: number;
  displayTime: string;
  message: string;
}

export type ControlSessionState = "imminent" | "live" | "upcoming" | "passed";

export interface EvaluatedControlSession extends ControlSessionConfig {
  state: ControlSessionState;
  isAlertActive: boolean;
  diffMinutes: number;
  countdownText: string;
}

export function parseHHMM(
  hhmm: string | undefined,
  fallbackHour: number,
  fallbackMinute: number
): { hour: number; minute: number; totalMinutes: number } {
  if (!hhmm || !hhmm.includes(":")) {
    return {
      hour: fallbackHour,
      minute: fallbackMinute,
      totalMinutes: fallbackHour * 60 + fallbackMinute,
    };
  }
  const [hRaw, mRaw] = hhmm.split(":").map(Number);
  if (
    Number.isNaN(hRaw) ||
    Number.isNaN(mRaw) ||
    hRaw < 0 ||
    hRaw > 23 ||
    mRaw < 0 ||
    mRaw > 59
  ) {
    return {
      hour: fallbackHour,
      minute: fallbackMinute,
      totalMinutes: fallbackHour * 60 + fallbackMinute,
    };
  }
  return { hour: hRaw, minute: mRaw, totalMinutes: hRaw * 60 + mRaw };
}

export function minutesToHHMM(totalMinutes: number): string {
  const clamped = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function getCostaRicaNow(now: Date = new Date()): CostaRicaNow {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: COSTA_RICA_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);

  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== "literal") map[p.type] = p.value;
  }

  const year = Number(map.year || now.getFullYear());
  const month = Math.max(0, Number(map.month || now.getMonth() + 1) - 1);
  const day = Number(map.day || now.getDate());
  const hour = Number(map.hour || 0) % 24;
  const minute = Number(map.minute || 0);
  const second = Number(map.second || 0);

  const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(
    day
  ).padStart(2, "0")}`;
  const hhmm = `${String(hour).padStart(2, "0")}:${String(minute).padStart(
    2,
    "0"
  )}`;

  const formattedClock = new Intl.DateTimeFormat("es-CR", {
    timeZone: COSTA_RICA_TIMEZONE,
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(now);

  const formattedDate = new Intl.DateTimeFormat("es-CR", {
    timeZone: COSTA_RICA_TIMEZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(now);

  return {
    dateStr,
    year,
    month,
    day,
    hour,
    minute,
    second,
    totalMinutes: hour * 60 + minute,
    hhmm,
    formattedClock,
    formattedDate,
  };
}

export function formatTime12hCR(hhmm?: string): string {
  if (!hhmm || !hhmm.includes(":")) return hhmm ? `${hhmm} CR` : "";
  const [hRaw, mRaw] = hhmm.split(":").map(Number);
  if (Number.isNaN(hRaw) || Number.isNaN(mRaw)) return `${hhmm} CR`;
  const suffix = hRaw >= 12 ? "p. m." : "a. m.";
  const h12 = hRaw % 12 === 0 ? 12 : hRaw % 12;
  return `${h12}:${String(mRaw).padStart(2, "0")} ${suffix} CR`;
}

export function formatTime12hLocal(
  dateStr: string,
  hhmmCR: string,
  targetTimeZone?: string
): string {
  const tz =
    targetTimeZone ||
    (typeof Intl !== "undefined"
      ? Intl.DateTimeFormat().resolvedOptions().timeZone
      : COSTA_RICA_TIMEZONE);
  const [y, m, d] = dateStr.split("-").map(Number);
  const parsed = parseHHMM(hhmmCR, 7, 0);
  if (!y || !m || !d) return hhmmCR;
  // Costa Rica es UTC-6 permanente (sin cambio de horario)
  const utcMs = Date.UTC(y, m - 1, d, parsed.hour + 6, parsed.minute, 0);
  try {
    return new Intl.DateTimeFormat("es-ES", {
      timeZone: tz,
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(utcMs));
  } catch {
    return formatTime12hCR(hhmmCR);
  }
}

export function formatRemaining(totalMins: number): string {
  const abs = Math.max(0, Math.round(totalMins));
  if (abs === 0) return "menos de 1 min";
  const hrs = Math.floor(abs / 60);
  const mins = abs % 60;
  if (hrs === 0) return `${mins} min`;
  if (mins === 0) return `${hrs} h`;
  return `${hrs} h ${mins} min`;
}

export function getWeekdayFromDateStr(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return 1;
  return new Date(y, m - 1, d).getDay(); // 0=Dom .. 6=Sáb
}

export function getControlSessionTimesForDate(
  dateStr: string,
  config: AttendanceConfig = INITIAL_ATTENDANCE_CONFIG
): {
  active: boolean;
  morningControlTime: string;
  afternoonControlTime: string;
} {
  const dayOfWeek = getWeekdayFromDateStr(dateStr);
  const override = (config.controlDateOverrides || []).find(
    (o) => o.date === dateStr
  );
  const weekdaySched = config.controlWeekdaySchedules?.[String(dayOfWeek)];
  const fallbackMorning =
    weekdaySched?.morningControlTime || config.morningControlTime || "10:50";
  const fallbackAfternoon =
    weekdaySched?.afternoonControlTime || config.afternoonControlTime || "15:50";

  // Sábado (6) y Domingo (0) nunca tienen sesión de control
  if (dayOfWeek === 0 || dayOfWeek === 6) {
    return {
      active: false,
      morningControlTime: fallbackMorning,
      afternoonControlTime: fallbackAfternoon,
    };
  }

  const isHoliday = (config.holidays || []).some((h) => h.date === dateStr);
  const workingDays = (config.workingDays || [1, 2, 3, 4, 5]).filter(
    (d) => d >= 1 && d <= 5
  );
  const isWorkingDay =
    workingDays.length === 0 ? true : workingDays.includes(dayOfWeek);

  if (!override && (isHoliday || !isWorkingDay || weekdaySched?.enabled === false)) {
    return {
      active: false,
      morningControlTime: fallbackMorning,
      afternoonControlTime: fallbackAfternoon,
    };
  }

  return {
    active: true,
    morningControlTime: override?.morningControlTime || fallbackMorning,
    afternoonControlTime: override?.afternoonControlTime || fallbackAfternoon,
  };
}

export function getControlSessionsForDate(
  dateStr: string,
  config: AttendanceConfig = INITIAL_ATTENDANCE_CONFIG
): ControlSessionConfig[] {
  const resolved = getControlSessionTimesForDate(dateStr, config);
  if (!resolved.active) return [];

  const mParsed = parseHHMM(resolved.morningControlTime, 10, 50);
  const aParsed = parseHHMM(resolved.afternoonControlTime, 15, 50);

  const mDisp = formatTime12hCR(minutesToHHMM(mParsed.totalMinutes));
  const aDisp = formatTime12hCR(minutesToHHMM(aParsed.totalMinutes));

  return [
    {
      id: "morning",
      periodLabel: "Sesión de la mañana",
      title: "Sesión de Control · Mañana",
      hour: mParsed.hour,
      minute: mParsed.minute,
      displayTime: mDisp,
      message: `Sesión de Control de la mañana a las ${mDisp} (hora Centroamérica / Costa Rica).`,
    },
    {
      id: "afternoon",
      periodLabel: "Sesión de la tarde",
      title: "Sesión de Control · Tarde",
      hour: aParsed.hour,
      minute: aParsed.minute,
      displayTime: aDisp,
      message: `Sesión de Control de la tarde a las ${aDisp} (hora Centroamérica / Costa Rica).`,
    },
  ];
}

export function evaluateControlSessions(
  crNow: CostaRicaNow,
  config: AttendanceConfig = INITIAL_ATTENDANCE_CONFIG
): EvaluatedControlSession[] {
  const sessions = getControlSessionsForDate(crNow.dateStr, config);
  return sessions.map((session) => {
    const targetMinutes = session.hour * 60 + session.minute;
    const diffMinutes = targetMinutes - crNow.totalMinutes;

    let state: ControlSessionState;
    let countdownText: string;

    if (diffMinutes > 15) {
      state = "upcoming";
      countdownText = `Faltan ${formatRemaining(diffMinutes)}`;
    } else if (diffMinutes > 0) {
      state = "imminent";
      countdownText = `Comienza en ${diffMinutes} min`;
    } else if (diffMinutes >= -15) {
      state = "live";
      countdownText =
        diffMinutes === 0
          ? "¡Es la hora exacta! En curso"
          : `Inició hace ${Math.abs(diffMinutes)} min`;
    } else {
      state = "passed";
      countdownText = "Finalizada por hoy";
    }

    return {
      ...session,
      state,
      isAlertActive: state === "imminent" || state === "live",
      diffMinutes,
      countdownText,
    };
  });
}

export interface EntryWindowStatus {
  shift: AttendanceShift;
  targetHHMM: string;
  openHHMM: string;
  closeHHMM: string;
  lateUntilHHMM: string;
  status: "upcoming" | "open" | "late" | "closed";
  minutesUntilOpen: number;
  minutesRemainingToClose: number;
  secondsRemainingToClose: number;
  delayMinutes: number;
  progressPercent: number;
}

export function evaluateEntryWindow(
  crNow: CostaRicaNow,
  shift: AttendanceShift,
  config: AttendanceConfig = INITIAL_ATTENDANCE_CONFIG
): EntryWindowStatus {
  const targetParsed =
    shift === "morning"
      ? parseHHMM(config.morningEntryTime, 7, 0)
      : parseHHMM(config.afternoonEntryTime, 13, 0);

  const before = Math.max(5, config.windowBeforeMinutes ?? 15);
  const after = Math.max(5, config.windowAfterMinutes ?? 15);
  const lateCutoff = Math.max(30, config.lateCutoffMinutes ?? 120);

  const openMin = targetParsed.totalMinutes - before;
  const closeMin = targetParsed.totalMinutes + after;
  const lateUntilMin = targetParsed.totalMinutes + lateCutoff;

  const currentSec = crNow.totalMinutes * 60 + crNow.second;
  const openSec = openMin * 60;
  const closeSec = closeMin * 60;
  const lateUntilSec = lateUntilMin * 60;

  let status: EntryWindowStatus["status"];
  if (currentSec < openSec) {
    status = "upcoming";
  } else if (currentSec <= closeSec) {
    status = "open";
  } else if (currentSec <= lateUntilSec) {
    status = "late";
  } else {
    status = "closed";
  }

  const totalWindowSec = Math.max(1, closeSec - openSec);
  const elapsedSec = Math.max(0, Math.min(totalWindowSec, currentSec - openSec));
  const progressPercent =
    status === "upcoming"
      ? 0
      : status === "open"
      ? Math.round((elapsedSec / totalWindowSec) * 100)
      : 100;

  return {
    shift,
    targetHHMM: minutesToHHMM(targetParsed.totalMinutes),
    openHHMM: minutesToHHMM(openMin),
    closeHHMM: minutesToHHMM(closeMin),
    lateUntilHHMM: minutesToHHMM(lateUntilMin),
    status,
    minutesUntilOpen: Math.max(0, Math.ceil((openSec - currentSec) / 60)),
    minutesRemainingToClose: Math.max(0, Math.floor((closeSec - currentSec) / 60)),
    secondsRemainingToClose: Math.max(0, closeSec - currentSec),
    delayMinutes: Math.max(0, Math.floor((currentSec - closeSec) / 60)),
    progressPercent,
  };
}
