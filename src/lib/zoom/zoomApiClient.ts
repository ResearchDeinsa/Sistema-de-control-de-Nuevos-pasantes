import { getCostaRicaNow } from "@/src/lib/time/costaRicaTime";
import {
  STATIC_ZOOM_MEETING_ID,
  STATIC_ZOOM_MEETING_URL,
  normalizeNameKey,
} from "@/src/lib/zoom/zoomHistory";
import type { ZoomParticipantSegment } from "@/src/services/adminTypes";

interface ZoomEnvConfig {
  accountId: string;
  clientId: string;
  clientSecret: string;
  meetingId: string;
  hostEmail?: string;
}

export function getZoomEnvConfig(): ZoomEnvConfig | null {
  const accountId = (process.env.ZOOM_ACCOUNT_ID || "").trim();
  const clientId = (process.env.ZOOM_CLIENT_ID || "").trim();
  const clientSecret = (process.env.ZOOM_CLIENT_SECRET || "").trim();
  const meetingId = (
    process.env.ZOOM_MEETING_ID || STATIC_ZOOM_MEETING_ID
  ).trim();
  const hostEmail = (process.env.ZOOM_HOST_EMAIL || "").trim() || undefined;

  if (!accountId || !clientId || !clientSecret) {
    return null;
  }
  return { accountId, clientId, clientSecret, meetingId, hostEmail };
}

function encodeZoomUuid(uuid: string): string {
  // Zoom exige doble codificación URL si el UUID empieza con "/" o contiene "//"
  if (uuid.startsWith("/") || uuid.includes("//")) {
    return encodeURIComponent(encodeURIComponent(uuid));
  }
  return encodeURIComponent(uuid);
}

interface ZoomRawParticipant {
  id?: string;
  user_id?: string;
  name?: string;
  user_email?: string;
  join_time?: string;
  leave_time?: string;
  duration?: number;
  status?: string;
  failover?: boolean;
  device?: string;
  location?: string;
  network_type?: string;
}

interface ZoomInstance {
  uuid: string;
  start_time?: string;
}

export interface ZoomApiSyncResult {
  ok: boolean;
  configured: boolean;
  meetingId: string;
  meetingUrl: string;
  hostEmail?: string;
  instancesCount: number;
  segments: ZoomParticipantSegment[];
  requiresPaidApiPlan?: boolean;
  error?: string;
}

async function fetchZoomAccessToken(cfg: ZoomEnvConfig): Promise<{
  ok: boolean;
  token?: string;
  error?: string;
}> {
  const basic = Buffer.from(`${cfg.clientId}:${cfg.clientSecret}`).toString(
    "base64"
  );
  const res = await fetch(
    `https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(
      cfg.accountId
    )}`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${basic}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      cache: "no-store",
    }
  );

  const data = (await res.json().catch(() => ({}))) as {
    access_token?: string;
    reason?: string;
    error?: string;
    message?: string;
  };

  if (!res.ok || !data.access_token) {
    return {
      ok: false,
      error:
        data.reason ||
        data.message ||
        data.error ||
        `Error OAuth Zoom (${res.status})`,
    };
  }
  return { ok: true, token: data.access_token };
}

async function zoomApiGet<T>(
  url: string,
  token: string
): Promise<{ ok: boolean; status: number; data: T | null; message?: string }> {
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });
  const json = (await res.json().catch(() => null)) as
    | (T & { message?: string })
    | null;
  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      data: json,
      message: json?.message || `HTTP ${res.status}`,
    };
  }
  return { ok: true, status: res.status, data: json };
}

function isPaidAccountRestriction(msg?: string): boolean {
  const low = (msg || "").toLowerCase();
  return (
    low.includes("paid account") ||
    low.includes("pro account") ||
    low.includes("upgrade") ||
    low.includes("insufficient privileges")
  );
}

function buildSegmentFromParticipant(
  p: ZoomRawParticipant,
  meetingId: string,
  instanceUuid: string,
  index: number
): ZoomParticipantSegment | null {
  const joinMs = p.join_time ? Date.parse(p.join_time) : NaN;
  if (Number.isNaN(joinMs)) return null;

  const parsedLeave = p.leave_time ? Date.parse(p.leave_time) : NaN;
  const durSec =
    typeof p.duration === "number" && p.duration > 0
      ? Math.round(p.duration)
      : !Number.isNaN(parsedLeave) && parsedLeave > joinMs
      ? Math.max(60, Math.round((parsedLeave - joinMs) / 1000))
      : 60;

  const leaveMs =
    !Number.isNaN(parsedLeave) && parsedLeave >= joinMs
      ? parsedLeave
      : joinMs + durSec * 1000;

  const participantName = (p.name || "Anónimo").trim() || "Anónimo";
  const date = getCostaRicaNow(new Date(joinMs)).dateStr;
  const noteParts = [p.device, p.location, p.network_type]
    .filter(Boolean)
    .join(" · ");

  return {
    id: `zapi-${meetingId}-${instanceUuid}-${p.user_id || p.id || normalizeNameKey(participantName) || "anon"}-${joinMs}-${index}`,
    meetingId,
    instanceUuid,
    date,
    participantName,
    userEmail: p.user_email ? p.user_email.trim() : undefined,
    zoomUserId: p.user_id || p.id || undefined,
    joinTimeMs: joinMs,
    leaveTimeMs: leaveMs,
    durationSeconds: durSec,
    durationMinutes: Math.max(1, Math.round(durSec / 60)),
    status: p.status,
    deviceOrPlaceNote:
      noteParts || (p.failover ? "Cambio de conexión (failover)" : undefined),
    source: "zoom_api",
  };
}

export async function syncZoomMeetingHistory(): Promise<ZoomApiSyncResult> {
  const cfg = getZoomEnvConfig();
  if (!cfg) {
    return {
      ok: false,
      configured: false,
      meetingId: STATIC_ZOOM_MEETING_ID,
      meetingUrl: STATIC_ZOOM_MEETING_URL,
      instancesCount: 0,
      segments: [],
      error:
        "Credenciales Server-to-Server OAuth de Zoom aún no configuradas en .env.local (ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID, ZOOM_CLIENT_SECRET).",
    };
  }

  try {
    const auth = await fetchZoomAccessToken(cfg);
    if (!auth.ok || !auth.token) {
      return {
        ok: false,
        configured: true,
        meetingId: cfg.meetingId,
        meetingUrl: STATIC_ZOOM_MEETING_URL,
        hostEmail: cfg.hostEmail,
        instancesCount: 0,
        segments: [],
        error: auth.error || "No se pudo obtener token OAuth de Zoom.",
      };
    }

    const token = auth.token;
    const instancesMap = new Map<string, ZoomInstance>();

    // 1. Instancias pasadas directas de la reunión estática
    const instRes = await zoomApiGet<{ meetings?: ZoomInstance[] }>(
      `https://api.zoom.us/v2/past_meetings/${encodeURIComponent(
        cfg.meetingId
      )}/instances`,
      token
    );
    for (const m of instRes.data?.meetings || []) {
      if (m.uuid) instancesMap.set(m.uuid, m);
    }

    // 2. Complementar con reporte mensual del anfitrión (últimos 30 días) filtrado por meetingId
    const toDate = getCostaRicaNow().dateStr;
    const fromDate = getCostaRicaNow(
      new Date(Date.now() - 29 * 24 * 60 * 60 * 1000)
    ).dateStr;
    const hostKey = cfg.hostEmail || "me";
    const userReportRes = await zoomApiGet<{
      meetings?: Array<{ id?: number | string; uuid?: string; start_time?: string }>;
    }>(
      `https://api.zoom.us/v2/report/users/${encodeURIComponent(
        hostKey
      )}/meetings?type=past&from=${fromDate}&to=${toDate}&page_size=100`,
      token
    );

    let paidPlanFlag = isPaidAccountRestriction(userReportRes.message);
    for (const m of userReportRes.data?.meetings || []) {
      if (String(m.id) === cfg.meetingId && m.uuid) {
        instancesMap.set(m.uuid, { uuid: m.uuid, start_time: m.start_time });
      }
    }

    const instances = Array.from(instancesMap.values()).sort((a, b) =>
      (b.start_time || "").localeCompare(a.start_time || "")
    );

    const segments: ZoomParticipantSegment[] = [];
    let firstError: string | undefined;

    for (const inst of instances.slice(0, 45)) {
      const encodedUuid = encodeZoomUuid(inst.uuid);
      let nextToken = "";
      let pageCount = 0;

      do {
        const qs = nextToken
          ? `page_size=300&next_page_token=${encodeURIComponent(nextToken)}`
          : "page_size=300";

        let partRes = await zoomApiGet<{
          participants?: ZoomRawParticipant[];
          next_page_token?: string;
        }>(
          `https://api.zoom.us/v2/report/meetings/${encodedUuid}/participants?${qs}`,
          token
        );

        if (!partRes.ok) {
          if (isPaidAccountRestriction(partRes.message)) {
            paidPlanFlag = true;
          }
          // Respaldo con endpoint past_meetings
          partRes = await zoomApiGet<{
            participants?: ZoomRawParticipant[];
            next_page_token?: string;
          }>(
            `https://api.zoom.us/v2/past_meetings/${encodedUuid}/participants?${qs}`,
            token
          );
          if (!partRes.ok && !firstError) {
            firstError = partRes.message;
            if (isPaidAccountRestriction(partRes.message)) {
              paidPlanFlag = true;
            }
          }
        }

        const list = partRes.data?.participants || [];
        list.forEach((raw, idx) => {
          const seg = buildSegmentFromParticipant(
            raw,
            cfg.meetingId,
            inst.uuid,
            segments.length + idx
          );
          if (seg) segments.push(seg);
        });

        nextToken = partRes.data?.next_page_token || "";
        pageCount += 1;
      } while (nextToken && pageCount < 5);
    }

    // 3. Intentar leer participantes en vivo si la sala está activa ahora mismo (si el plan lo permite)
    const liveRes = await zoomApiGet<{ participants?: ZoomRawParticipant[] }>(
      `https://api.zoom.us/v2/metrics/meetings/${encodeURIComponent(
        cfg.meetingId
      )}/participants?type=live&page_size=300`,
      token
    );
    if (liveRes.ok && liveRes.data?.participants?.length) {
      liveRes.data.participants.forEach((raw, idx) => {
        const seg = buildSegmentFromParticipant(
          raw,
          cfg.meetingId,
          `live-${toDate}`,
          segments.length + idx
        );
        if (seg) segments.push(seg);
      });
    }

    return {
      ok: segments.length > 0 || (!firstError && !paidPlanFlag),
      configured: true,
      meetingId: cfg.meetingId,
      meetingUrl: STATIC_ZOOM_MEETING_URL,
      hostEmail: cfg.hostEmail,
      instancesCount: instances.length,
      segments,
      requiresPaidApiPlan: paidPlanFlag,
      error:
        segments.length === 0 && (firstError || paidPlanFlag)
          ? firstError ||
            "La cuenta Zoom gratuita (Basic) restringe los reportes por API; puedes importar gratis el archivo CSV desde Zoom Web Reports."
          : undefined,
    };
  } catch (err) {
    return {
      ok: false,
      configured: true,
      meetingId: cfg.meetingId,
      meetingUrl: STATIC_ZOOM_MEETING_URL,
      hostEmail: cfg.hostEmail,
      instancesCount: 0,
      segments: [],
      error: err instanceof Error ? err.message : "Error consultando API de Zoom.",
    };
  }
}
