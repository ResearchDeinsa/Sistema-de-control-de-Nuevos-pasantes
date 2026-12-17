import { COSTA_RICA_TIMEZONE, getCostaRicaNow } from "@/src/lib/time/costaRicaTime";
import type { PasanteUser, ZoomParticipantSegment } from "@/src/services/adminTypes";

export const STATIC_ZOOM_MEETING_ID = "81037616585";
export const STATIC_ZOOM_MEETING_URL = "https://us06web.zoom.us/j/81037616585";

export function normalizeNameKey(raw: string): string {
  return (raw || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function formatCrTime(ms?: number): string {
  if (!ms || Number.isNaN(ms)) return "—";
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

export function formatCrDateLabel(dateStr: string): string {
  if (!dateStr) return "—";
  try {
    const [y, m, d] = dateStr.split("-").map(Number);
    if (!y || !m || !d) return dateStr;
    const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    return new Intl.DateTimeFormat("es-CR", {
      timeZone: COSTA_RICA_TIMEZONE,
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(dt);
  } catch {
    return dateStr;
  }
}

export function formatMinutesReadable(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  if (safe === 0) return "0 min";
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hrs === 0) return `${mins} min`;
  if (mins === 0) return `${hrs} h`;
  return `${hrs} h ${mins} min`;
}

export interface ZoomTimelineEntry {
  segmentId: string;
  joinTimeMs: number;
  leaveTimeMs: number;
  durationMinutes: number;
  participantNameUsed: string;
  eventKind: "primer_ingreso" | "reingreso" | "cambio_lugar";
  eventLabel: string;
  exitLabel: string;
  detailNote?: string;
}

export interface ZoomDailyPersonSummary {
  key: string;
  date: string;
  displayName: string;
  aliasesUsed: string[];
  userEmail?: string;
  zoomUserId?: string;
  firstJoinMs: number;
  lastLeaveMs: number;
  totalMinutes: number;
  reentriesCount: number;
  placeChangesCount: number;
  timeline: ZoomTimelineEntry[];
}

export interface ZoomDayGroup {
  date: string;
  dateLabel: string;
  totalParticipants: number;
  totalMinutes: number;
  entries: ZoomDailyPersonSummary[];
}

/**
 * Agrupa los tramos de Zoom por día (CR) y por persona, detectando entradas,
 * salidas, reingresos y posibles cambios de lugar/dispositivo/nombre.
 */
export function groupZoomSegmentsByDay(
  segments: ZoomParticipantSegment[]
): ZoomDayGroup[] {
  const byDay = new Map<string, ZoomParticipantSegment[]>();
  for (const seg of segments) {
    if (!seg.date) continue;
    const list = byDay.get(seg.date) || [];
    list.push(seg);
    byDay.set(seg.date, list);
  }

  const days = Array.from(byDay.entries()).sort((a, b) => b[0].localeCompare(a[0]));

  return days.map(([date, daySegments]) => {
    const byPerson = new Map<string, ZoomParticipantSegment[]>();

    for (const seg of daySegments) {
      const emailKey = (seg.userEmail || "").trim().toLowerCase();
      const nameKey = normalizeNameKey(seg.participantName) || "anonimo";
      const personKey = emailKey
        ? `email:${emailKey}`
        : seg.zoomUserId
        ? `name:${nameKey}`
        : `name:${nameKey}`;
      const list = byPerson.get(personKey) || [];
      list.push(seg);
      byPerson.set(personKey, list);
    }

    const entries: ZoomDailyPersonSummary[] = [];

    for (const [key, list] of byPerson.entries()) {
      const sorted = [...list].sort((a, b) => a.joinTimeMs - b.joinTimeMs);
      const aliasesUsed = Array.from(
        new Set(sorted.map((s) => s.participantName.trim()).filter(Boolean))
      );
      const primary = sorted[0];
      let totalSeconds = 0;
      let reentriesCount = 0;
      let placeChangesCount = 0;
      const timeline: ZoomTimelineEntry[] = [];

      for (let i = 0; i < sorted.length; i += 1) {
        const cur = sorted[i];
        const prev = i > 0 ? sorted[i - 1] : null;
        const durSec =
          cur.durationSeconds > 0
            ? cur.durationSeconds
            : Math.max(60, Math.round((cur.leaveTimeMs - cur.joinTimeMs) / 1000));
        const durMin = Math.max(1, Math.round(durSec / 60));
        totalSeconds += durSec;

        let eventKind: ZoomTimelineEntry["eventKind"] = "primer_ingreso";
        let eventLabel = "Ingresó";
        let detailNote: string | undefined = cur.deviceOrPlaceNote;

        if (prev) {
          const overlaps = cur.joinTimeMs < prev.leaveTimeMs - 15000;
          const quickSwitch =
            cur.joinTimeMs - prev.leaveTimeMs <= 120000 &&
            ((cur.zoomUserId && prev.zoomUserId && cur.zoomUserId !== prev.zoomUserId) ||
              cur.participantName.trim() !== prev.participantName.trim());

          if (overlaps || quickSwitch) {
            eventKind = "cambio_lugar";
            eventLabel = "Se cambió de dispositivo o lugar";
            placeChangesCount += 1;
            if (!detailNote) {
              detailNote = overlaps
                ? "Sesión simultánea o cambio directo de dispositivo/nombre"
                : "Reconexión inmediata con cambio de dispositivo/nombre";
            }
          } else {
            eventKind = "reingreso";
            eventLabel = "Volvió a entrar";
            reentriesCount += 1;
          }
        }

        const isLast = i === sorted.length - 1;
        const exitLabel = isLast
          ? cur.leaveTimeMs > cur.joinTimeMs
            ? "Salió"
            : "En curso / sin salida"
          : "Volvió a salir";

        timeline.push({
          segmentId: cur.id,
          joinTimeMs: cur.joinTimeMs,
          leaveTimeMs: cur.leaveTimeMs,
          durationMinutes: durMin,
          participantNameUsed: cur.participantName || "Anónimo",
          eventKind,
          eventLabel,
          exitLabel,
          detailNote,
        });
      }

      entries.push({
        key,
        date,
        displayName: aliasesUsed[0] || primary.participantName || "Anónimo",
        aliasesUsed,
        userEmail: sorted.find((s) => s.userEmail)?.userEmail,
        zoomUserId: sorted.find((s) => s.zoomUserId)?.zoomUserId,
        firstJoinMs: sorted[0].joinTimeMs,
        lastLeaveMs: Math.max(...sorted.map((s) => s.leaveTimeMs || s.joinTimeMs)),
        totalMinutes: Math.max(1, Math.round(totalSeconds / 60)),
        reentriesCount,
        placeChangesCount,
        timeline,
      });
    }

    entries.sort((a, b) => a.firstJoinMs - b.firstJoinMs);

    return {
      date,
      dateLabel: formatCrDateLabel(date),
      totalParticipants: entries.length,
      totalMinutes: entries.reduce((acc, e) => acc + e.totalMinutes, 0),
      entries,
    };
  });
}

export function resolvePasanteMatch(
  zoomName: string,
  zoomEmail: string | undefined,
  pasantes: PasanteUser[],
  aliases: Record<string, string>
): PasanteUser | null {
  const emailLow = (zoomEmail || "").trim().toLowerCase();
  if (emailLow) {
    const byEmail = pasantes.find((p) => p.email.toLowerCase() === emailLow);
    if (byEmail) return byEmail;
  }

  const nameKey = normalizeNameKey(zoomName);
  if (nameKey && aliases[nameKey]) {
    const aliasTarget = aliases[nameKey].toLowerCase();
    const byAlias = pasantes.find((p) => p.email.toLowerCase() === aliasTarget);
    if (byAlias) return byAlias;
  }

  if (!nameKey || nameKey === "anonimo" || nameKey === "guest") return null;

  const exactMatches = pasantes.filter(
    (p) => normalizeNameKey(p.name) === nameKey
  );
  if (exactMatches.length === 1) return exactMatches[0];

  // Si coincide de forma única por primer nombre + apellido parcial
  const partialMatches = pasantes.filter((p) => {
    const pn = normalizeNameKey(p.name);
    return pn.includes(nameKey) || nameKey.includes(pn);
  });
  if (partialMatches.length === 1) return partialMatches[0];

  return null;
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result;
}

function parseZoomDateTime(raw: string): number | null {
  const cleaned = (raw || "").trim();
  if (!cleaned) return null;
  // Formato ISO directo
  const isoTs = Date.parse(cleaned);
  if (!Number.isNaN(isoTs) && cleaned.includes("T")) return isoTs;

  // Formatos Zoom CSV: MM/DD/YYYY HH:MM:SS AM/PM  o  DD/MM/YYYY HH:MM:SS
  const m = cleaned.match(
    /^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})[\s,T]+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*(AM|PM|a\.?\s*m\.?|p\.?\s*m\.?))?/i
  );
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    const year = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    let hour = Number(m[4]);
    const minute = Number(m[5]);
    const second = Number(m[6] || 0);
    const mer = (m[7] || "").toLowerCase();
    if (mer.startsWith("p") && hour < 12) hour += 12;
    if (mer.startsWith("a") && hour === 12) hour = 0;

    // Zoom USA suele exportar MM/DD/YYYY salvo que a > 12 (DD/MM/YYYY)
    const month = a > 12 ? b : a;
    const day = a > 12 ? a : b;
    // Asumir zona Costa Rica (-06:00) si no incluye zona explícita
    const isoGuess = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(
      2,
      "0"
    )}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:${String(
      second
    ).padStart(2, "0")}-06:00`;
    const parsed = Date.parse(isoGuess);
    if (!Number.isNaN(parsed)) return parsed;
  }

  const fallback = Date.parse(cleaned);
  return Number.isNaN(fallback) ? null : fallback;
}

/**
 * Parsea reportes CSV oficiales descargados desde Zoom (Web Portal -> Reports -> Usage).
 */
export function parseZoomParticipantsCsv(
  csvText: string,
  meetingId: string = STATIC_ZOOM_MEETING_ID
): ZoomParticipantSegment[] {
  const lines = csvText
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) return [];

  // Buscar fila de encabezado de participantes (a veces Zoom pone metadata en las primeras 2-3 filas)
  let headerIdx = -1;
  let headers: string[] = [];
  for (let i = 0; i < Math.min(lines.length, 10); i += 1) {
    const cols = splitCsvLine(lines[i]).map((c) => normalizeNameKey(c));
    if (
      cols.some((c) => c.includes("name") || c.includes("nombre")) &&
      cols.some((c) => c.includes("join") || c.includes("entrada") || c.includes("hora"))
    ) {
      headerIdx = i;
      headers = cols;
      break;
    }
  }

  if (headerIdx === -1) return [];

  const idxName = headers.findIndex(
    (h) => h.includes("name") || h.includes("nombre")
  );
  const idxEmail = headers.findIndex(
    (h) => h.includes("email") || h.includes("correo")
  );
  const idxJoin = headers.findIndex(
    (h) => h.includes("join") || h.includes("entrada") || h.includes("inicio")
  );
  const idxLeave = headers.findIndex(
    (h) => h.includes("leave") || h.includes("salida") || h.includes("fin")
  );
  const idxDur = headers.findIndex(
    (h) => h.includes("duration") || h.includes("duracion")
  );

  const segments: ZoomParticipantSegment[] = [];

  for (let i = headerIdx + 1; i < lines.length; i += 1) {
    const row = splitCsvLine(lines[i]);
    if (row.length < 2) continue;
    const rawName = (idxName >= 0 ? row[idxName] : row[0]) || "Anónimo";
    const email = idxEmail >= 0 ? row[idxEmail] : "";
    const joinMs = idxJoin >= 0 ? parseZoomDateTime(row[idxJoin]) : null;
    if (!joinMs) continue;

    const parsedDurMin = idxDur >= 0 ? Number((row[idxDur] || "").replace(/[^0-9.]/g, "")) : 0;
    const leaveMsParsed = idxLeave >= 0 ? parseZoomDateTime(row[idxLeave]) : null;
    const leaveMs =
      leaveMsParsed && leaveMsParsed >= joinMs
        ? leaveMsParsed
        : joinMs + Math.max(1, Math.round(parsedDurMin || 1)) * 60000;

    const durationSeconds = Math.max(
      60,
      Math.round((leaveMs - joinMs) / 1000) || Math.round((parsedDurMin || 1) * 60)
    );
    const durationMinutes = Math.max(1, Math.round(durationSeconds / 60));
    const date = getCostaRicaNow(new Date(joinMs)).dateStr;

    segments.push({
      id: `zcsv-${date}-${normalizeNameKey(rawName) || "anon"}-${joinMs}-${i}`,
      meetingId,
      instanceUuid: `csv-${date}`,
      date,
      participantName: rawName.trim() || "Anónimo",
      userEmail: email ? email.trim() : undefined,
      joinTimeMs: joinMs,
      leaveTimeMs: leaveMs,
      durationSeconds,
      durationMinutes,
      source: "zoom_csv",
    });
  }

  return segments;
}
