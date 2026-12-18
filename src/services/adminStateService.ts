"use client";

import type { LiveStateAction } from "@/src/lib/state/liveStateStore";
import {
  ONBOARDING_MODULES,
  type OnboardingModule,
} from "./onboardingModules";
import {
  AbsenceReport,
  AgendaEvent,
  AttendanceConfig,
  AttendanceDailyCode,
  AttendanceRecord,
  AttendanceShift,
  ChatMessage,
  ControlWheelEntry,
  ControlWheelNote,
  EditableModule,
  INITIAL_ABSENCES,
  INITIAL_AGENDA,
  INITIAL_ATTENDANCE_CODES,
  INITIAL_ATTENDANCE_CONFIG,
  INITIAL_ATTENDANCE_RECORDS,
  INITIAL_CHAT_MESSAGES,
  INITIAL_DEPARTMENTS,
  INITIAL_FEEDBACKS,
  INITIAL_LEADERS,
  INITIAL_LICITACIONES,
  INITIAL_MODULES,
  INITIAL_PASANTES,
  INITIAL_POLICY_DOCUMENTS,
  INITIAL_SPECIAL_SCHEDULES,
  INITIAL_SUGGESTIONS,
  INITIAL_SUPER_ADMINS,
  INITIAL_TASKS,
  INITIAL_TRELLO_CARDS,
  INITIAL_TRELLO_PROJECTS,
  INITIAL_WEBMAIL_SYNC_STATUS,
  INITIAL_ZOOM_SYNC_STATUS,
  LeaderUser,
  LicitacionItem,
  LicitacionStatus,
  LicitacionSubfase,
  LiveAppState,
  mergePasanteProgress,
  ModuleDocument,
  ModuleOverrideData,
  PasanteOnboardingProgress,
  PasanteTask,
  PasanteUser,
  PlatformFeedbackItem,
  PlatformFeedbackStatus,
  PolicyDocumentItem,
  RankingEntry,
  SectorArea,
  SpecialScheduleGrant,
  SuggestionMailboxItem,
  SuperAdminUser,
  SupervisorFeedback,
  TrelloCard,
  TrelloProject,
  WebmailSyncStatus,
  ZoomParticipantSegment,
  ZoomSyncStatus,
} from "./adminTypes";

export * from "./adminTypes";

export interface MergedOnboardingModule extends OnboardingModule {
  department?: string;
  whyImportant?: string;
  videoUrl?: string;
  videoTitle?: string;
  customDocuments?: ModuleDocument[];
}

const STORAGE_KEYS = {
  DEPARTMENTS: "deinsa_lap_departments_v2",
  PASANTES: "deinsa_lap_pasantes_list_v2",
  LEADERS: "deinsa_lap_leaders_list_v2",
  SUPER_ADMINS: "deinsa_lap_super_admins_v2",
  MODULES: "deinsa_lap_editable_modules_v2",
  MODULE_OVERRIDES: "deinsa_lap_module_overrides_v2",
  CHAT: "deinsa_lap_chat_messages_v2",
  TASKS: "deinsa_lap_tasks_v2",
  FEEDBACKS: "deinsa_lap_feedbacks_v2",
  AGENDA: "deinsa_lap_agenda_v2",
  ATTENDANCE_CONFIG: "deinsa_lap_attendance_config_v2",
  ATTENDANCE_CODES: "deinsa_lap_attendance_codes_v2",
  ATTENDANCE_RECORDS: "deinsa_lap_attendance_records_v2",
  ABSENCES: "deinsa_lap_absences_v2",
  SUGGESTIONS: "deinsa_lap_suggestions_v2",
  SPECIAL_SCHEDULES: "deinsa_lap_special_schedules_v2",
  LICITACIONES: "deinsa_lap_licitaciones_v2",
  WEBMAIL_SYNC_STATUS: "deinsa_lap_webmail_sync_status_v2",
  POLICY_DOCUMENTS: "deinsa_lap_policy_documents_v2",
  ZOOM_SEGMENTS: "deinsa_lap_zoom_segments_v2",
  ZOOM_SYNC_STATUS: "deinsa_lap_zoom_sync_status_v2",
  ZOOM_PERSON_ALIASES: "deinsa_lap_zoom_person_aliases_v2",
  CONTROL_WHEEL_HISTORY: "deinsa_lap_control_wheel_history_v2",
  CONTROL_WHEEL_CYCLE: "deinsa_lap_control_wheel_cycle_v2",
  CONTROL_WHEEL_NOTES: "deinsa_lap_control_wheel_notes_v2",
  PLATFORM_FEEDBACKS: "deinsa_lap_platform_feedbacks_v2",
  TRELLO_PROJECTS: "deinsa_lap_trello_projects_v2",
  TRELLO_CARDS: "deinsa_lap_trello_cards_v2",
  SERVER_RESET_AT: "deinsa_lap_server_reset_at_v2",
  CURRENT_USER_EMAIL: "deinsa_lap_current_user_email",
};

let broadcastChannel: BroadcastChannel | null = null;
function getChannel(): BroadcastChannel | null {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") {
    return null;
  }
  if (!broadcastChannel) {
    broadcastChannel = new BroadcastChannel("deinsa_live_sync");
  }
  return broadcastChannel;
}

const memoryCache: Record<string, unknown> = {};

function safeGet<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  if (key in memoryCache && memoryCache[key] !== undefined) {
    return memoryCache[key] as T;
  }
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as T) : fallback;
    if (raw) memoryCache[key] = parsed;
    return parsed;
  } catch {
    return fallback;
  }
}

function emitStateEvent() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event("deinsa_state_change"));
  try {
    getChannel()?.postMessage({ type: "sync", at: Date.now() });
  } catch {
    // ignore
  }
}

function stripLargeAttachments<T>(value: T): T {
  if (!Array.isArray(value)) return value;
  return value.map((entry) => {
    if (
      entry &&
      typeof entry === "object" &&
      ("attachmentDataUrl" in entry ||
        "pdfDataUrl" in entry ||
        "fileDataUrl" in entry)
    ) {
      const copy = { ...(entry as Record<string, unknown>) };
      delete copy.attachmentDataUrl;
      delete copy.pdfDataUrl;
      delete copy.fileDataUrl;
      return copy;
    }
    return entry;
  }) as unknown as T;
}

function safeSet<T>(key: string, value: T, emit = true): void {
  if (typeof window === "undefined") return;
  memoryCache[key] = value;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Si localStorage supera la cuota (por imágenes base64), guarda una copia liviana
    // en localStorage y conserva las imágenes completas en memoryCache y en /api/live-state.
    try {
      window.localStorage.setItem(
        key,
        JSON.stringify(stripLargeAttachments(value))
      );
    } catch {
      // ignore
    }
  }
  if (emit) emitStateEvent();
}

function mergeById<T extends { id: string }>(serverList: T[], localList: T[]): T[] {
  const map = new Map<string, T>();
  for (const item of serverList) {
    if (item?.id) map.set(item.id, item);
  }
  for (const item of localList) {
    if (item?.id && !map.has(item.id)) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values());
}

let seqCounter = 0;
function createUniqueId(prefix: string): string {
  seqCounter = (seqCounter + 1) % 100000;
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${seqCounter}-${rand}`;
}

let lastHydratedVersion = 0;
let lastHydratedResetAt = 0;
let lastHydratedLicVersion = 0;
let latestLicVersionFromServer = 0;
let postMutationSeq = 0;
let licSyncInFlight: Promise<void> | null = null;
let initialSyncDone = false;
let inFlightSyncPromise: Promise<LiveAppState | null> | null = null;
let inFlightPostCount = 0;
let lastStorageBackend: "supabase" | "local-file" | "vercel-ephemeral" | null =
  null;
const liveSubscribers = new Set<() => void>();
let sharedPollTimer: number | null = null;
let visibilityListenerAttached = false;

function notifyLiveSubscribers() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("deinsa_state_change"));
  }
  liveSubscribers.forEach((cb) => {
    try {
      cb();
    } catch {
      // ignore subscriber callback error
    }
  });
}

function hydrateLocalFromServer(
  state: LiveAppState,
  fromMutation = false
): boolean {
  if (typeof window === "undefined") return false;
  if (state.unchanged) {
    return false;
  }

  const knownResetAt = safeGet<number>(STORAGE_KEYS.SERVER_RESET_AT, 0);
  const incomingResetAt = state.lastResetAt || 0;
  const isFreshReset =
    Boolean(state.lastResetAt) &&
    incomingResetAt > Math.max(knownResetAt, lastHydratedResetAt);

  const incomingVersion = state.version || 0;
  if (!isFreshReset && !fromMutation) {
    if (inFlightPostCount > 0) {
      return false;
    }
    if (incomingVersion > 0 && incomingVersion < lastHydratedVersion) {
      return false;
    }
  }

  const versionChanged =
    isFreshReset ||
    fromMutation ||
    incomingVersion === 0 ||
    incomingVersion !== lastHydratedVersion;

  if (isFreshReset && state.lastResetAt) {
    safeSet(STORAGE_KEYS.SERVER_RESET_AT, state.lastResetAt, false);
    lastHydratedResetAt = state.lastResetAt;
  }
  if (incomingVersion > lastHydratedVersion || isFreshReset) {
    lastHydratedVersion = incomingVersion;
  }

  if (!versionChanged) {
    return false;
  }

  // Protección ante contenedores fríos efímeros (sin Supabase configurado en Vercel):
  // evita borrar cachés locales con datos más completos si llega un snapshot inicial vacío
  const localPasantes = safeGet<PasanteUser[]>(STORAGE_KEYS.PASANTES, []);
  const localMessages = safeGet<ChatMessage[]>(STORAGE_KEYS.CHAT, []);
  const isBlankColdServer =
    !fromMutation &&
    !isFreshReset &&
    lastStorageBackend === "vercel-ephemeral" &&
    incomingVersion <= 3 &&
    (state.pasantes || []).length <= 2 &&
    (localPasantes.length > (state.pasantes || []).length ||
      localMessages.length > (state.chatMessages || []).length);

  if (isBlankColdServer) {
    return true;
  }

  safeSet(STORAGE_KEYS.DEPARTMENTS, state.departments, false);
  safeSet(STORAGE_KEYS.PASANTES, state.pasantes, false);
  safeSet(STORAGE_KEYS.LEADERS, state.leaders, false);
  safeSet(STORAGE_KEYS.SUPER_ADMINS, state.superAdmins, false);
  safeSet(STORAGE_KEYS.MODULES, state.modules, false);
  safeSet(STORAGE_KEYS.MODULE_OVERRIDES, state.moduleOverrides || {}, false);
  safeSet(STORAGE_KEYS.CHAT, state.chatMessages, false);
  safeSet(STORAGE_KEYS.TASKS, state.tasks, false);
  safeSet(STORAGE_KEYS.FEEDBACKS, state.feedbacks, false);

  let serverBehindLocal = false;

  if (isFreshReset || incomingVersion > 1) {
    safeSet(STORAGE_KEYS.AGENDA, state.agenda || [], false);
    safeSet(
      STORAGE_KEYS.ATTENDANCE_CONFIG,
      state.attendanceConfig || INITIAL_ATTENDANCE_CONFIG,
      false
    );
    safeSet(STORAGE_KEYS.ATTENDANCE_CODES, state.attendanceCodes || [], false);
    safeSet(
      STORAGE_KEYS.ATTENDANCE_RECORDS,
      state.attendanceRecords || [],
      false
    );
    safeSet(STORAGE_KEYS.ABSENCES, state.absences || [], false);
    safeSet(STORAGE_KEYS.SUGGESTIONS, state.suggestions || [], false);
    safeSet(STORAGE_KEYS.SPECIAL_SCHEDULES, state.specialSchedules || [], false);
    if (!state.partialHeavyOmitted) {
      safeSet(STORAGE_KEYS.LICITACIONES, state.licitaciones || [], false);
      safeSet(
        STORAGE_KEYS.POLICY_DOCUMENTS,
        state.policyDocuments && state.policyDocuments.length > 0
          ? state.policyDocuments
          : INITIAL_POLICY_DOCUMENTS,
        false
      );
      if (state.licitacionesVersion) {
        lastHydratedLicVersion = state.licitacionesVersion;
        try {
          window.localStorage.setItem(
            "deinsa_lap_lic_ver_v1",
            String(state.licitacionesVersion)
          );
        } catch {
          // ignore
        }
      }
    } else if (
      state.licitacionesVersion &&
      typeof window !== "undefined"
    ) {
      latestLicVersionFromServer = state.licitacionesVersion;
      const storedLicVer = Number(
        window.localStorage.getItem("deinsa_lap_lic_ver_v1") || "0"
      );
      const localLicCount = safeGet<LicitacionItem[]>(STORAGE_KEYS.LICITACIONES, []).length;
      const isLicRoute = window.location.pathname.includes("licitaciones");
      if (
        (isLicRoute || storedLicVer > 0) &&
        ((lastHydratedLicVersion !== state.licitacionesVersion &&
          storedLicVer !== state.licitacionesVersion) ||
          (isLicRoute &&
            localLicCount === 0 &&
            lastHydratedLicVersion !== state.licitacionesVersion))
      ) {
        void syncLicitacionesSliceFromServer(state.licitacionesVersion);
      }
    }
    if (state.webmailSyncStatus) {
      safeSet(STORAGE_KEYS.WEBMAIL_SYNC_STATUS, state.webmailSyncStatus, false);
    }
    safeSet(STORAGE_KEYS.ZOOM_SEGMENTS, state.zoomSegments || [], false);
    if (state.zoomSyncStatus) {
      safeSet(STORAGE_KEYS.ZOOM_SYNC_STATUS, state.zoomSyncStatus, false);
    }
    safeSet(
      STORAGE_KEYS.ZOOM_PERSON_ALIASES,
      state.zoomPersonAliases || {},
      false
    );
    safeSet(
      STORAGE_KEYS.CONTROL_WHEEL_HISTORY,
      state.controlWheelHistory || [],
      false
    );
    safeSet(
      STORAGE_KEYS.CONTROL_WHEEL_CYCLE,
      state.controlWheelCycle || 1,
      false
    );
    safeSet(
      STORAGE_KEYS.CONTROL_WHEEL_NOTES,
      state.controlWheelNotes || [],
      false
    );
    safeSet(
      STORAGE_KEYS.PLATFORM_FEEDBACKS,
      state.platformFeedbacks || [],
      false
    );
    safeSet(
      STORAGE_KEYS.TRELLO_PROJECTS,
      state.trelloProjects && state.trelloProjects.length > 0
        ? state.trelloProjects
        : INITIAL_TRELLO_PROJECTS,
      false
    );
    safeSet(
      STORAGE_KEYS.TRELLO_CARDS,
      state.trelloCards || INITIAL_TRELLO_CARDS,
      false
    );
  } else {
    const localAgenda = safeGet<AgendaEvent[]>(STORAGE_KEYS.AGENDA, []);
    const mergedAgenda = mergeById(state.agenda || [], localAgenda);
    if (mergedAgenda.length > (state.agenda || []).length) serverBehindLocal = true;
    safeSet(STORAGE_KEYS.AGENDA, mergedAgenda, false);

    const localCfg = safeGet<AttendanceConfig | null>(
      STORAGE_KEYS.ATTENDANCE_CONFIG,
      null
    );
    if (state.attendanceConfig) {
      if (
        localCfg &&
        (localCfg.updatedAt || 0) > (state.attendanceConfig.updatedAt || 0)
      ) {
        serverBehindLocal = true;
      } else {
        safeSet(STORAGE_KEYS.ATTENDANCE_CONFIG, state.attendanceConfig, false);
      }
    }

    if (state.attendanceCodes) {
      const localCodes = safeGet<AttendanceDailyCode[]>(
        STORAGE_KEYS.ATTENDANCE_CODES,
        []
      );
      const mergedCodes = [...state.attendanceCodes];
      for (const lc of localCodes) {
        const idx = mergedCodes.findIndex(
          (sc) => sc.date === lc.date && sc.shift === lc.shift
        );
        if (idx !== -1 && (lc.generatedAt || 0) > (mergedCodes[idx].generatedAt || 0)) {
          mergedCodes[idx] = lc;
          serverBehindLocal = true;
        }
      }
      safeSet(STORAGE_KEYS.ATTENDANCE_CODES, mergedCodes, false);
    }

    const localRecs = safeGet<AttendanceRecord[]>(
      STORAGE_KEYS.ATTENDANCE_RECORDS,
      []
    );
    const mergedRecs = mergeById(state.attendanceRecords || [], localRecs);
    if (mergedRecs.length > (state.attendanceRecords || []).length) {
      serverBehindLocal = true;
    }
    safeSet(STORAGE_KEYS.ATTENDANCE_RECORDS, mergedRecs, false);

    const localAbs = safeGet<AbsenceReport[]>(STORAGE_KEYS.ABSENCES, []);
    const mergedAbs = mergeById(state.absences || [], localAbs);
    if (mergedAbs.length > (state.absences || []).length) {
      serverBehindLocal = true;
    }
    safeSet(STORAGE_KEYS.ABSENCES, mergedAbs, false);

    const localSug = safeGet<SuggestionMailboxItem[]>(
      STORAGE_KEYS.SUGGESTIONS,
      []
    );
    const mergedSug = mergeById(state.suggestions || [], localSug);
    if (mergedSug.length > (state.suggestions || []).length) {
      serverBehindLocal = true;
    }
    safeSet(STORAGE_KEYS.SUGGESTIONS, mergedSug, false);

    const localGrants = safeGet<SpecialScheduleGrant[]>(
      STORAGE_KEYS.SPECIAL_SCHEDULES,
      []
    );
    const mergedGrants = mergeById(state.specialSchedules || [], localGrants);
    if (mergedGrants.length > (state.specialSchedules || []).length) {
      serverBehindLocal = true;
    }
    safeSet(STORAGE_KEYS.SPECIAL_SCHEDULES, mergedGrants, false);

    if (!state.partialHeavyOmitted) {
      const localLics = safeGet<LicitacionItem[]>(STORAGE_KEYS.LICITACIONES, []);
      const mergedLics = mergeById(state.licitaciones || [], localLics);
      if (mergedLics.length > (state.licitaciones || []).length) {
        serverBehindLocal = true;
      }
      safeSet(STORAGE_KEYS.LICITACIONES, mergedLics, false);
    }
    if (state.webmailSyncStatus) {
      safeSet(STORAGE_KEYS.WEBMAIL_SYNC_STATUS, state.webmailSyncStatus, false);
    }
    safeSet(STORAGE_KEYS.ZOOM_SEGMENTS, state.zoomSegments || [], false);
    if (state.zoomSyncStatus) {
      safeSet(STORAGE_KEYS.ZOOM_SYNC_STATUS, state.zoomSyncStatus, false);
    }
    safeSet(
      STORAGE_KEYS.ZOOM_PERSON_ALIASES,
      state.zoomPersonAliases || {},
      false
    );
    safeSet(
      STORAGE_KEYS.CONTROL_WHEEL_HISTORY,
      state.controlWheelHistory || [],
      false
    );
    safeSet(
      STORAGE_KEYS.CONTROL_WHEEL_CYCLE,
      state.controlWheelCycle || 1,
      false
    );
    safeSet(
      STORAGE_KEYS.CONTROL_WHEEL_NOTES,
      state.controlWheelNotes || [],
      false
    );
    safeSet(
      STORAGE_KEYS.PLATFORM_FEEDBACKS,
      state.platformFeedbacks || [],
      false
    );
  }

  notifyLiveSubscribers();
  return serverBehindLocal;
}

let pendingPostQueue: Promise<boolean> = Promise.resolve(true);

function syncLicitacionesSliceFromServer(targetVersion: number): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (licSyncInFlight) return licSyncInFlight;
  licSyncInFlight = (async () => {
    try {
      const res = await fetch("/api/live-state?only=licitaciones", {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        licitaciones?: LicitacionItem[];
        licitacionesVersion?: number;
      };
      if (Array.isArray(data.licitaciones)) {
        safeSet(STORAGE_KEYS.LICITACIONES, data.licitaciones, false);
        const ver = data.licitacionesVersion || targetVersion || 1;
        lastHydratedLicVersion = ver;
        try {
          window.localStorage.setItem("deinsa_lap_lic_ver_v1", String(ver));
        } catch {
          // ignore
        }
        notifyLiveSubscribers();
      }
    } catch {
      // ignore transient licitaciones slice error
    } finally {
      licSyncInFlight = null;
    }
  })();
  return licSyncInFlight;
}

const LOW_PRIORITY_ACTIONS = new Set<LiveStateAction["type"]>([
  "ping_presence",
  "record_pasante_activity",
  "end_pasante_session",
]);

function postLiveAction(action: LiveStateAction): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  inFlightPostCount += 1;
  postMutationSeq += 1;
  const maxAttempts = LOW_PRIORITY_ACTIONS.has(action.type) ? 1 : 3;

  const task = pendingPostQueue
    .catch(() => false)
    .then(async () => {
      try {
        const body = JSON.stringify(action);
        for (let attempt = 0; attempt < maxAttempts; attempt++) {
          try {
            const res = await fetch("/api/live-state", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body,
              // keepalive evita abortar mensajes/aceptaciones justo al recargar o navegar (límite ~64KB)
              keepalive: body.length < 55000,
            });
            const hdr = res.headers.get("X-Deinsa-Storage");
            if (
              hdr === "supabase" ||
              hdr === "local-file" ||
              hdr === "vercel-ephemeral"
            ) {
              lastStorageBackend = hdr;
            }
            if (res.ok) {
              const updated = (await res.json()) as LiveAppState;
              initialSyncDone = true;
              inFlightPostCount = Math.max(0, inFlightPostCount - 1);
              hydrateLocalFromServer(updated, true);
              try {
                getChannel()?.postMessage({ type: "sync", at: Date.now() });
              } catch {
                // ignore
              }
              return true;
            }
          } catch {
            // retry on transient network error
          }
          if (attempt < maxAttempts - 1) {
            await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
          }
        }
        inFlightPostCount = Math.max(0, inFlightPostCount - 1);
        return false;
      } catch {
        inFlightPostCount = Math.max(0, inFlightPostCount - 1);
        return false;
      }
    });

  pendingPostQueue = task;
  return task;
}

const lastPresencePingAt: Record<string, number> = {};

function ensureSharedPolling() {
  if (typeof window === "undefined") return;
  if (sharedPollTimer === null && liveSubscribers.size > 0) {
    sharedPollTimer = window.setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        return;
      }
      void AdminStateService.syncFromServer();
    }, 2500);
  }
  if (!visibilityListenerAttached && typeof document !== "undefined") {
    visibilityListenerAttached = true;
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && liveSubscribers.size > 0) {
        void AdminStateService.syncFromServer();
      }
    });
  }
}

export const AdminStateService = {
  hasSyncedFromServer(): boolean {
    return initialSyncDone;
  },

  getStorageBackend(): "supabase" | "local-file" | "vercel-ephemeral" | null {
    return lastStorageBackend;
  },

  ensureLicitacionesLoaded(): Promise<void> {
    if (typeof window === "undefined") return Promise.resolve();
    const localCount = safeGet<LicitacionItem[]>(STORAGE_KEYS.LICITACIONES, []).length;
    const storedVer = Number(
      window.localStorage.getItem("deinsa_lap_lic_ver_v1") || "0"
    );
    const targetVer = latestLicVersionFromServer || 1;
    if (
      localCount === 0 ||
      (latestLicVersionFromServer > 0 &&
        storedVer !== latestLicVersionFromServer &&
        lastHydratedLicVersion !== latestLicVersionFromServer)
    ) {
      return syncLicitacionesSliceFromServer(targetVer);
    }
    return Promise.resolve();
  },

  async syncFromServer(): Promise<LiveAppState | null> {
    if (typeof window === "undefined") return null;
    if (inFlightSyncPromise) {
      return inFlightSyncPromise;
    }

    inFlightSyncPromise = (async () => {
      const seqAtStart = postMutationSeq;
      try {
        const query =
          lastHydratedVersion > 0
            ? `/api/live-state?lite=1&sinceVersion=${lastHydratedVersion}`
            : "/api/live-state?lite=1";
        const res = await fetch(query, { cache: "no-store" });
        const hdr = res.headers.get("X-Deinsa-Storage");
        if (
          hdr === "supabase" ||
          hdr === "local-file" ||
          hdr === "vercel-ephemeral"
        ) {
          lastStorageBackend = hdr;
        }
        if (!res.ok) return null;
        const state = (await res.json()) as LiveAppState;
        initialSyncDone = true;
        if (state.unchanged) {
          if (state.licitacionesVersion) {
            latestLicVersionFromServer = state.licitacionesVersion;
            const storedLicVer = Number(
              window.localStorage.getItem("deinsa_lap_lic_ver_v1") || "0"
            );
            if (
              (window.location.pathname.includes("licitaciones") || storedLicVer > 0) &&
              state.licitacionesVersion !== lastHydratedLicVersion &&
              storedLicVer !== state.licitacionesVersion
            ) {
              void syncLicitacionesSliceFromServer(state.licitacionesVersion);
            }
          }
          return null;
        }
        if (inFlightPostCount > 0 || seqAtStart !== postMutationSeq) {
          return state;
        }
        const serverNeedsWarmup = hydrateLocalFromServer(state, false);
        if (serverNeedsWarmup) {
          void postLiveAction({
            type: "sync_client_snapshot",
            snapshot: {
              attendanceConfig: this.getAttendanceConfig(),
              attendanceCodes: this.getAttendanceCodes(),
              attendanceRecords: this.getAttendanceRecords(),
              absences: this.getAbsences(),
              suggestions: this.getSuggestions(),
              agenda: this.getAgenda(),
              specialSchedules: this.getSpecialSchedules(),
              ...(!state.partialHeavyOmitted
                ? { licitaciones: this.getLicitaciones() }
                : {}),
            },
          });
        }
        return state;
      } catch {
        return null;
      } finally {
        inFlightSyncPromise = null;
      }
    })();

    return inFlightSyncPromise;
  },

  subscribeLiveState(onUpdate: () => void, _intervalMs = 1800): () => void {
    void _intervalMs;
    if (typeof window === "undefined") return () => {};

    let active = true;
    const safeCallback = () => {
      if (active) onUpdate();
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key && e.key.startsWith("deinsa_lap_") && active) {
        onUpdate();
      }
    };

    liveSubscribers.add(safeCallback);
    ensureSharedPolling();

    window.addEventListener("storage", handleStorage);

    const ch = getChannel();
    const handleBroadcast = () => {
      if (active) onUpdate();
    };
    ch?.addEventListener("message", handleBroadcast);

    void this.syncFromServer().then(() => {
      if (active) onUpdate();
    });

    return () => {
      active = false;
      liveSubscribers.delete(safeCallback);
      window.removeEventListener("storage", handleStorage);
      ch?.removeEventListener("message", handleBroadcast);
      if (liveSubscribers.size === 0 && sharedPollTimer !== null) {
        window.clearInterval(sharedPollTimer);
        sharedPollTimer = null;
      }
    };
  },

  respondAgendaMeeting(
    eventId: string,
    participantEmail: string,
    response: "accepted" | "declined" | "maybe"
  ): void {
    const agenda = this.getAgenda();

    const next = agenda.map((event) => {
      if (event.id !== eventId || !event.participants) {
        return event;
      }

      return {
        ...event,
        participants: event.participants.map((participant) =>
          participant.email.toLowerCase() === participantEmail.toLowerCase()
            ? {
                ...participant,
                response,
                respondedAt: Date.now(),
              }
            : participant
        ),
      };
    });

    safeSet(STORAGE_KEYS.AGENDA, next);
    void postLiveAction({
      type: "respond_agenda_meeting",
      eventId,
      participantEmail,
      response,
    });
  },

  // Departamentos fijos configurados
  getDepartments(): string[] {
    return [...INITIAL_DEPARTMENTS];
  },

  createDepartment(_name: string): string[] {
    void _name;
    safeSet(STORAGE_KEYS.DEPARTMENTS, INITIAL_DEPARTMENTS);
    return [...INITIAL_DEPARTMENTS];
  },

  deleteDepartment(_name: string): void {
    void _name;
    safeSet(STORAGE_KEYS.DEPARTMENTS, INITIAL_DEPARTMENTS);
  },

  // Pasantes
  getPasantes(): PasanteUser[] {
    return safeGet<PasanteUser[]>(STORAGE_KEYS.PASANTES, INITIAL_PASANTES);
  },

  setPasantes(list: PasanteUser[]) {
    safeSet(STORAGE_KEYS.PASANTES, list);
  },

  getCurrentPasante(fallbackEmail?: string): PasanteUser | null {
    if (typeof window === "undefined") return null;
    const storedEmail = window.localStorage.getItem(STORAGE_KEYS.CURRENT_USER_EMAIL);
    const candidateEmail =
      storedEmail && storedEmail !== "pasante@deinsaglobal.com"
        ? storedEmail
        : fallbackEmail && fallbackEmail !== "pasante@deinsaglobal.com"
        ? fallbackEmail
        : storedEmail || fallbackEmail;

    if (!candidateEmail) return null;
    const list = this.getPasantes();
    return (
      list.find((p) => p.email.toLowerCase() === candidateEmail.toLowerCase()) ||
      null
    );
  },

  acceptPasanteToDepartment(
    pasanteId: string,
    department: SectorArea | string,
    project = "Plataforma Onboarding",
    pasanteEmail?: string,
    forceReassign = false
  ): PasanteUser | null {
    const pasantes = this.getPasantes();
    const idx = pasantes.findIndex(
      (p) =>
        p.id === pasanteId ||
        (pasanteEmail && p.email.toLowerCase() === pasanteEmail.toLowerCase())
    );
    if (idx === -1) return null;

    const existingRejected = pasantes[idx].rejectedDepartments || [];
    pasantes[idx] = {
      ...pasantes[idx],
      department,
      project,
      status: "activo",
      rejectedDepartments: existingRejected.filter((d) => d !== department),
      currentModuleTitle: pasantes[idx].currentModuleTitle.includes("Bloqueado")
        ? "GitHub"
        : pasantes[idx].currentModuleTitle,
      moduleRoute: pasantes[idx].moduleRoute.map((m, i) =>
        m.status === "Bloqueado"
          ? { ...m, status: i === 0 ? "En curso" : "Pendiente" }
          : m
      ),
    };

    this.setPasantes(pasantes);
    void postLiveAction({
      type: "accept_pasante_to_dept",
      pasanteId: pasantes[idx].id,
      pasanteEmail: pasantes[idx].email,
      department,
      project,
      forceReassign,
    }).then((ok) => {
      if (!ok) {
        void this.syncFromServer();
      }
    });
    return pasantes[idx];
  },

  rejectPasanteFromDepartment(
    pasanteId: string,
    department: string,
    pasanteEmail?: string
  ): void {
    const pasantes = this.getPasantes();
    const idx = pasantes.findIndex(
      (p) =>
        p.id === pasanteId ||
        (pasanteEmail && p.email.toLowerCase() === pasanteEmail.toLowerCase())
    );
    if (idx === -1) return;

    const rejected = new Set(pasantes[idx].rejectedDepartments || []);
    rejected.add(department);
    const wasInDept = pasantes[idx].department === department;

    pasantes[idx] = {
      ...pasantes[idx],
      rejectedDepartments: Array.from(rejected),
      ...(wasInDept
        ? {
            department: "Sin asignar",
            project: "Sin asignar",
            status: "pendiente_departamento",
            currentModuleTitle: "Bloqueado hasta asignación",
            moduleRoute: pasantes[idx].moduleRoute.map((m) => ({
              ...m,
              status: "Bloqueado",
            })),
          }
        : {}),
    };

    this.setPasantes(pasantes);
    void postLiveAction({
      type: "reject_pasante_from_dept",
      pasanteId: pasantes[idx].id,
      pasanteEmail: pasantes[idx].email,
      department,
    });
  },

  assignPasanteDepartment(
    pasanteId: string,
    department: SectorArea | string,
    project: string
  ): PasanteUser | null {
    const pasantes = this.getPasantes();
    const idx = pasantes.findIndex((p) => p.id === pasanteId);
    if (idx === -1) return null;

    const isUnassigned = department === "Sin asignar";
    const existingRejected = pasantes[idx].rejectedDepartments || [];

    pasantes[idx] = {
      ...pasantes[idx],
      department,
      project: isUnassigned ? "Sin asignar" : project,
      status: isUnassigned ? "pendiente_departamento" : "activo",
      rejectedDepartments: isUnassigned
        ? existingRejected
        : existingRejected.filter((d) => d !== department),
      currentModuleTitle: isUnassigned
        ? "Bloqueado hasta asignación"
        : pasantes[idx].currentModuleTitle.includes("Bloqueado")
        ? "GitHub"
        : pasantes[idx].currentModuleTitle,
      moduleRoute: pasantes[idx].moduleRoute.map((m, i) =>
        isUnassigned
          ? { ...m, status: "Bloqueado" }
          : m.status === "Bloqueado"
          ? { ...m, status: i === 0 ? "En curso" : "Pendiente" }
          : m
      ),
    };

    this.setPasantes(pasantes);
    void postLiveAction({
      type: "assign_pasante",
      pasanteId: pasantes[idx].id,
      pasanteEmail: pasantes[idx].email,
      department,
      project,
    }).then((ok) => {
      if (!ok) {
        void this.syncFromServer();
      }
    });
    return pasantes[idx];
  },

  updatePasante(pasanteId: string, patch: Partial<PasanteUser>): PasanteUser | null {
    const pasantes = this.getPasantes();
    const idx = pasantes.findIndex((p) => p.id === pasanteId);
    if (idx === -1) return null;
    pasantes[idx] = { ...pasantes[idx], ...patch };
    this.setPasantes(pasantes);
    void postLiveAction({ type: "update_pasante", pasanteId, patch });
    return pasantes[idx];
  },

  deletePasante(pasanteId: string): void {
    const filtered = this.getPasantes().filter((p) => p.id !== pasanteId);
    this.setPasantes(filtered);
    void postLiveAction({ type: "delete_pasante", pasanteId });
  },

  toggleBlockPasante(pasanteId: string): boolean {
    const pasantes = this.getPasantes();
    const idx = pasantes.findIndex((p) => p.id === pasanteId);
    if (idx === -1) return false;

    pasantes[idx].status =
      pasantes[idx].status === "bloqueado" ? "activo" : "bloqueado";
    this.setPasantes(pasantes);
    void postLiveAction({ type: "toggle_block_pasante", pasanteId });
    return pasantes[idx].status === "bloqueado";
  },

  approvePasante(pasanteId: string): void {
    const pasantes = this.getPasantes();
    const idx = pasantes.findIndex((p) => p.id === pasanteId);
    if (idx === -1) return;

    if (
      pasantes[idx].status === "pendiente_departamento" ||
      pasantes[idx].status === "bloqueado"
    ) {
      pasantes[idx].status = "activo";
    }
    this.setPasantes(pasantes);
    void postLiveAction({
      type: "update_pasante",
      pasanteId,
      patch: { status: "activo" },
    });
  },

  confirmPasanteOnboardingWeek(
    pasanteId: string,
    confirmed: boolean,
    leaderName?: string
  ): void {
    const pasantes = this.getPasantes();
    const idx = pasantes.findIndex((p) => p.id === pasanteId);
    if (idx !== -1) {
      pasantes[idx] = {
        ...pasantes[idx],
        onboardingWeekConfirmed: confirmed,
        onboardingWeekConfirmedBy: confirmed
          ? leaderName || "Líder de Departamento"
          : undefined,
        onboardingWeekConfirmedAt: confirmed ? Date.now() : undefined,
      };
      this.setPasantes(pasantes);
    }
    void postLiveAction({
      type: "confirm_pasante_onboarding_week",
      pasanteId,
      confirmed,
      leaderName,
    });
  },

  cleanTestAccountsPreserveFixed(): Promise<unknown> {
    return postLiveAction({ type: "clean_test_accounts_preserve_fixed" });
  },

  registerNewPasante(name: string, email: string): PasanteUser {
    const cleanEmail = email.trim().toLowerCase();
    const pasantes = this.getPasantes();
    const exists = pasantes.find(
      (p) => p.email.toLowerCase() === cleanEmail
    );
    if (exists) {
      exists.lastConnection = "En línea";
      exists.connectedToday = true;
      exists.lastSeenAt = Date.now();
      this.setPasantes(pasantes);
      void postLiveAction({
        type: "register_pasante",
        id: exists.id,
        name,
        email: cleanEmail,
      });
      return exists;
    }

    const newId = createUniqueId("pas");
    const newPasante: PasanteUser = {
      id: newId,
      name: name.trim() || cleanEmail.split("@")[0] || "Nuevo Pasante",
      email: cleanEmail,
      role: "pasante",
      status: "pendiente_departamento",
      department: "Sin asignar",
      project: "Sin asignar",
      rejectedDepartments: [],
      modulesCompleted: 0,
      totalModules: 8,
      streakDays: 1,
      badgesCount: 0,
      points: 50,
      lastActivity: "Recién registrado",
      lastConnection: "En línea",
      connectedToday: true,
      lastSeenAt: Date.now(),
      avatarColor: "bg-[#F05A28] text-white",
      currentModuleTitle: "Bloqueado hasta asignación",
      overallPercent: 0,
      moduleRoute: [
        { id: "1", title: "GitHub", status: "Bloqueado" },
        { id: "2", title: "React / Next.js", status: "Bloqueado" },
        { id: "3", title: "Node.js / Express", status: "Bloqueado" },
        { id: "4", title: "Supabase / Firebase", status: "Bloqueado" },
        { id: "5", title: "Notion", status: "Bloqueado" },
        { id: "6", title: "Make", status: "Bloqueado" },
        { id: "7", title: "n8n", status: "Bloqueado" },
        { id: "8", title: "IA (Gemini Studio)", status: "Bloqueado" },
      ],
    };

    pasantes.unshift(newPasante);
    this.setPasantes(pasantes);
    void postLiveAction({
      type: "register_pasante",
      id: newId,
      name,
      email: cleanEmail,
    });
    return newPasante;
  },

  async registerNewPasanteAndSync(
    name: string,
    email: string
  ): Promise<boolean> {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || cleanEmail === "pasante@deinsaglobal.com") return false;
    const pasantes = this.getPasantes();
    const exists = pasantes.find((p) => p.email.toLowerCase() === cleanEmail);
    const id = exists?.id || createUniqueId("pas");
    if (!exists) {
      this.registerNewPasante(name, cleanEmail);
      return await pendingPostQueue;
    }
    return await postLiveAction({
      type: "register_pasante",
      id,
      name,
      email: cleanEmail,
    });
  },

  pingPasantePresence(email: string, route?: string, sessionId?: string): void {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || cleanEmail === "pasante@deinsaglobal.com") return;

    const now = Date.now();
    if (now - (lastPresencePingAt[cleanEmail] || 0) < 25000) return;
    lastPresencePingAt[cleanEmail] = now;

    const pasantes = this.getPasantes();
    const idx = pasantes.findIndex(
      (p) => p.email.toLowerCase() === cleanEmail
    );
    if (idx !== -1) {
      pasantes[idx].lastConnection = "En línea";
      pasantes[idx].connectedToday = true;
      pasantes[idx].lastSeenAt = now;
      safeSet(STORAGE_KEYS.PASANTES, pasantes, false);
    }
    void postLiveAction({
      type: "ping_presence",
      email: cleanEmail,
      route,
      sessionId,
    });
  },

  trackPasanteActivity(payload: {
    email: string;
    route?: string;
    action: string;
    detail?: string;
    sessionId?: string;
  }): void {
    const cleanEmail = payload.email.trim().toLowerCase();
    if (!cleanEmail || cleanEmail === "pasante@deinsaglobal.com") return;
    lastPresencePingAt[cleanEmail] = Date.now();
    void postLiveAction({
      type: "record_pasante_activity",
      email: cleanEmail,
      route: payload.route,
      action: payload.action,
      detail: payload.detail,
      sessionId: payload.sessionId,
    });
  },

  endPasanteSession(email: string, sessionId?: string): void {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || cleanEmail === "pasante@deinsaglobal.com") return;
    void postLiveAction({
      type: "end_pasante_session",
      email: cleanEmail,
      sessionId,
    });
  },

  syncPasanteProgress(payload: {
    email: string;
    modulesCompleted: number;
    overallPercent: number;
    badgesCount: number;
    points: number;
    currentModuleTitle: string;
    moduleRoute: PasanteUser["moduleRoute"];
    onboardingProgress?: PasanteOnboardingProgress;
  }): void {
    const cleanEmail = payload.email.trim().toLowerCase();
    if (!cleanEmail || cleanEmail === "pasante@deinsaglobal.com") return;

    const pasantes = this.getPasantes();
    const idx = pasantes.findIndex(
      (p) => p.email.toLowerCase() === cleanEmail
    );
    if (idx !== -1) {
      const mergedProg = payload.onboardingProgress
        ? mergePasanteProgress(
            pasantes[idx].onboardingProgress,
            payload.onboardingProgress
          )
        : pasantes[idx].onboardingProgress;
      pasantes[idx] = {
        ...pasantes[idx],
        modulesCompleted: payload.modulesCompleted,
        overallPercent: payload.overallPercent,
        badgesCount: payload.badgesCount,
        points: payload.points,
        currentModuleTitle: payload.currentModuleTitle,
        moduleRoute: payload.moduleRoute,
        ...(mergedProg ? { onboardingProgress: mergedProg } : {}),
        lastActivity: "Avance actualizado",
        lastConnection: "En línea",
        connectedToday: true,
        lastSeenAt: Date.now(),
      };
      this.setPasantes(pasantes);
    }

    void postLiveAction({
      type: "sync_pasante_progress",
      ...payload,
      email: cleanEmail,
    });
  },

  // Leaders / Supervisores (Departamento asignado por Super Admin)
  getLeaders(): LeaderUser[] {
    return safeGet<LeaderUser[]>(STORAGE_KEYS.LEADERS, INITIAL_LEADERS);
  },

  setLeaders(list: LeaderUser[]) {
    safeSet(STORAGE_KEYS.LEADERS, list);
  },

  getLeaderDepartment(leaderEmail = "supervisor@gmail.com"): string {
    const list = this.getLeaders();
    const found =
      list.find((l) => l.email.toLowerCase() === leaderEmail.toLowerCase()) ||
      list[0];
    if (found?.sector && found.sector !== "Sin asignar") {
      return found.sector;
    }
    return leaderEmail.trim().toLowerCase() === "supervisor@gmail.com"
      ? "Todos los departamentos"
      : "Research and Developer";
  },

  assignLeaderDepartment(leaderId: string, sector: string): Promise<boolean> {
    const current = this.getLeaders();
    const targetEmail = current.find((l) => l.id === leaderId)?.email;
    const list = current.map((l) => {
      if (l.id !== leaderId) return l;
      if (sector === "Sin asignar") {
        return { ...l, sector, status: "bloqueado" as const };
      }
      return {
        ...l,
        sector,
        status: "activo" as const,
        permissions: {
          viewModuleProgress: true,
          viewConnections: true,
          viewDeliveries: true,
          viewRanking: true,
          editModules: true,
          gradeInterns: true,
        },
        lastAccess: l.lastAccess.startsWith("Pendiente")
          ? "Autorizado por Super Admin"
          : l.lastAccess,
      };
    });
    this.setLeaders(list);
    return postLiveAction({
      type: "assign_leader_department",
      leaderId,
      leaderEmail: targetEmail,
      sector,
    }).then((ok) => {
      if (!ok) {
        void this.syncFromServer();
      }
      return ok;
    });
  },

  addLeader(leader: Omit<LeaderUser, "id">): LeaderUser {
    const leaders = this.getLeaders();
    const newL: LeaderUser = {
      ...leader,
      id: `lead-${Date.now()}`,
    };
    leaders.unshift(newL);
    this.setLeaders(leaders);
    void postLiveAction({ type: "add_leader", leader });
    return newL;
  },

  toggleLeaderStatus(leaderId: string): void {
    const leaders = this.getLeaders();
    const idx = leaders.findIndex((l) => l.id === leaderId);
    if (idx !== -1) {
      leaders[idx].status =
        leaders[idx].status === "activo" ? "bloqueado" : "activo";
      this.setLeaders(leaders);
      void postLiveAction({ type: "toggle_leader_status", leaderId });
    }
  },

  approveLeader(
    leaderId: string,
    sector?: string,
    permissions?: LeaderUser["permissions"]
  ): Promise<boolean> {
    const leaders = this.getLeaders();
    const idx = leaders.findIndex((l) => l.id === leaderId);
    const targetEmail = idx !== -1 ? leaders[idx].email : undefined;
    if (idx !== -1) {
      leaders[idx] = {
        ...leaders[idx],
        status: "activo",
        sector: sector || leaders[idx].sector,
        permissions: permissions ?? {
          viewModuleProgress: true,
          viewConnections: true,
          viewDeliveries: true,
          viewRanking: true,
          editModules: true,
          gradeInterns: true,
        },
        lastAccess: "Autorizado por Super Admin",
      };
      this.setLeaders(leaders);
    }
    return postLiveAction({
      type: "approve_leader",
      leaderId,
      leaderEmail: targetEmail,
      sector,
      permissions,
    }).then((ok) => {
      if (!ok) {
        void this.syncFromServer();
      }
      return ok;
    });
  },

  deleteLeader(leaderId: string): void {
    const next = this.getLeaders().filter((l) => l.id !== leaderId);
    this.setLeaders(next);
    void postLiveAction({ type: "delete_leader", leaderId });
  },

  convertPasanteToLeader(pasanteId: string, sector?: string): void {
    const pasante = this.getPasantes().find((p) => p.id === pasanteId);
    if (!pasante) return;
    const nextSector =
      sector ||
      (pasante.department && pasante.department !== "Sin asignar"
        ? pasante.department
        : "Sin asignar");

    this.setPasantes(this.getPasantes().filter((p) => p.id !== pasanteId));
    const leaders = this.getLeaders();
    const existing = leaders.find(
      (l) => l.email.toLowerCase() === pasante.email.toLowerCase()
    );
    if (!existing) {
      leaders.unshift({
        id: `lead-${Date.now()}`,
        name: pasante.name,
        email: pasante.email,
        role: "lider",
        sector: nextSector,
        status: "activo",
        assignedPasanteIds: [],
        permissions: {
          viewModuleProgress: true,
          viewConnections: true,
          viewDeliveries: true,
          viewRanking: true,
          editModules: true,
          gradeInterns: true,
        },
        accessExpiry: "30 jun 2027",
        twoFactorActive: false,
        lastAccess: "Promovido por Super Admin",
      });
      this.setLeaders(leaders);
    }
    void postLiveAction({
      type: "convert_pasante_to_leader",
      pasanteId,
      sector: nextSector,
    });
  },

  convertLeaderToPasante(leaderId: string): void {
    const leader = this.getLeaders().find((l) => l.id === leaderId);
    if (!leader) return;

    this.setLeaders(this.getLeaders().filter((l) => l.id !== leaderId));
    const hasSector = leader.sector && leader.sector !== "Sin asignar";
    const pasantes = this.getPasantes();
    if (
      !pasantes.some((p) => p.email.toLowerCase() === leader.email.toLowerCase())
    ) {
      pasantes.unshift({
        id: `pas-${Date.now()}`,
        name: leader.name,
        email: leader.email,
        role: "pasante",
        status: hasSector ? "activo" : "pendiente_departamento",
        department: hasSector ? leader.sector : "Sin asignar",
        project: hasSector ? "Plataforma Onboarding" : "Sin asignar",
        rejectedDepartments: [],
        modulesCompleted: 0,
        totalModules: 8,
        streakDays: 1,
        badgesCount: 0,
        points: 50,
        lastActivity: "Reasignado a Pasante por Super Admin",
        lastConnection: "En línea",
        connectedToday: true,
        lastSeenAt: Date.now(),
        avatarColor: "bg-[#F05A28] text-white",
        currentModuleTitle: hasSector ? "GitHub" : "Bloqueado hasta asignación",
        overallPercent: 0,
        moduleRoute: [
          { id: "m1", title: "GitHub", status: hasSector ? "En curso" : "Bloqueado" },
          { id: "m2", title: "React / Next.js", status: hasSector ? "Pendiente" : "Bloqueado" },
          { id: "m3", title: "Node.js / Express", status: hasSector ? "Pendiente" : "Bloqueado" },
          { id: "m4", title: "Supabase / Firebase", status: hasSector ? "Pendiente" : "Bloqueado" },
          { id: "m5", title: "Notion", status: hasSector ? "Pendiente" : "Bloqueado" },
          { id: "m6", title: "Make", status: hasSector ? "Pendiente" : "Bloqueado" },
          { id: "m7", title: "n8n", status: hasSector ? "Pendiente" : "Bloqueado" },
          { id: "m8", title: "IA (Gemini)", status: hasSector ? "Pendiente" : "Bloqueado" },
        ],
      });
      this.setPasantes(pasantes);
    }
    void postLiveAction({ type: "convert_leader_to_pasante", leaderId });
  },

  updatePasanteDetails(pasanteId: string, patch: Partial<PasanteUser>): void {
    const next = this.getPasantes().map((p) =>
      p.id === pasanteId ? { ...p, ...patch } : p
    );
    this.setPasantes(next);
    void postLiveAction({ type: "update_pasante", pasanteId, patch });
  },

  // Módulos reales (8 módulos base + modificaciones en vivo del Supervisor)
  getModuleOverrides(): Record<string, ModuleOverrideData> {
    return safeGet<Record<string, ModuleOverrideData>>(
      STORAGE_KEYS.MODULE_OVERRIDES,
      {}
    );
  },

  getMergedOnboardingModules(department?: string): MergedOnboardingModule[] {
    const overrides = this.getModuleOverrides();
    return ONBOARDING_MODULES.map((base) => {
      const ov = overrides[base.id];
      if (!ov) return base;
      // Si el override es específico de otro departamento, aplicar solo si coincide o es global
      if (
        department &&
        ov.department &&
        ov.department !== "Todos" &&
        ov.department !== department
      ) {
        return base;
      }
      return {
        ...base,
        technology: ov.technology ?? base.technology,
        shortTitle: ov.shortTitle ?? base.shortTitle,
        whatInternLearns: ov.whatInternLearns ?? base.whatInternLearns,
        overview: ov.overview ?? base.overview,
        practiceTitle: ov.practiceTitle ?? base.practiceTitle,
        practiceDescription: ov.practiceDescription ?? base.practiceDescription,
        practiceChecklist: ov.practiceChecklist ?? base.practiceChecklist,
        lessons: ov.lessons ?? base.lessons,
        quiz: ov.quiz !== undefined ? ov.quiz : base.quiz,
        department: ov.department,
        whyImportant: ov.whyImportant,
        videoUrl: ov.videoUrl,
        videoTitle: ov.videoTitle,
        customDocuments: ov.customDocuments,
      };
    });
  },

  saveModuleOverride(override: ModuleOverrideData): void {
    const map = this.getModuleOverrides();
    map[override.moduleId] = override;
    safeSet(STORAGE_KEYS.MODULE_OVERRIDES, map);
    void postLiveAction({ type: "upsert_module_override", override });
  },

  getModules(): EditableModule[] {
    return safeGet<EditableModule[]>(STORAGE_KEYS.MODULES, INITIAL_MODULES);
  },

  setModules(list: EditableModule[]) {
    safeSet(STORAGE_KEYS.MODULES, list);
  },

  updateModule(mod: EditableModule): void {
    const list = this.getModules();
    const idx = list.findIndex((m) => m.id === mod.id);
    if (idx !== -1) {
      list[idx] = mod;
    } else {
      list.push(mod);
    }
    this.setModules(list);
    void postLiveAction({ type: "upsert_module", module: mod });
  },

  // Chat
  getChatMessages(): ChatMessage[] {
    return safeGet<ChatMessage[]>(STORAGE_KEYS.CHAT, INITIAL_CHAT_MESSAGES);
  },

  sendChatMessage(
    msg: Omit<ChatMessage, "id" | "timestamp" | "read">
  ): ChatMessage {
    const messages = this.getChatMessages();
    const id = createUniqueId("msg");
    const timestamp = new Date().toLocaleTimeString("es-CO", {
      hour: "2-digit",
      minute: "2-digit",
    });
    const newMsg: ChatMessage = {
      ...msg,
      id,
      timestamp,
      read: false,
    };
    messages.push(newMsg);
    safeSet(STORAGE_KEYS.CHAT, messages);
    void postLiveAction({
      type: "send_chat",
      message: { ...msg, id, timestamp },
    });
    return newMsg;
  },

  // Tasks (CRUD Tasklist)
  getTasks(): PasanteTask[] {
    return safeGet<PasanteTask[]>(STORAGE_KEYS.TASKS, INITIAL_TASKS);
  },

  setTasks(list: PasanteTask[]): void {
    safeSet(STORAGE_KEYS.TASKS, list);
  },

  createTask(data: Omit<PasanteTask, "id">): PasanteTask {
    const list = this.getTasks();
    const created: PasanteTask = {
      ...data,
      id: `tsk-${Date.now()}`,
    };
    const next = [created, ...list];
    this.setTasks(next);
    void postLiveAction({ type: "upsert_task", task: created });
    return created;
  },

  updateTask(task: PasanteTask): void {
    const list = this.getTasks();
    const idx = list.findIndex((t) => t.id === task.id);
    if (idx !== -1) {
      list[idx] = task;
    } else {
      list.unshift(task);
    }
    this.setTasks(list);
    void postLiveAction({ type: "upsert_task", task });
  },

  deleteTask(taskId: string): void {
    const filtered = this.getTasks().filter((t) => t.id !== taskId);
    this.setTasks(filtered);
    void postLiveAction({ type: "delete_task", taskId });
  },

  submitTaskReview(taskId: string, link: string, note: string): void {
    const tasks = this.getTasks();
    const idx = tasks.findIndex((t) => t.id === taskId);
    if (idx !== -1) {
      tasks[idx].submissionLink = link;
      tasks[idx].noteForSupervisor = note;
      tasks[idx].status = "entregado";
      safeSet(STORAGE_KEYS.TASKS, tasks);
      void postLiveAction({ type: "submit_task", taskId, link, note });
    }
  },

  // Feedbacks
  getFeedbacks(): SupervisorFeedback[] {
    return safeGet<SupervisorFeedback[]>(
      STORAGE_KEYS.FEEDBACKS,
      INITIAL_FEEDBACKS
    );
  },

  addFeedbackReply(feedbackId: string, text: string, isIntern = true): void {
    const list = this.getFeedbacks();
    const idx = list.findIndex((f) => f.id === feedbackId);
    if (idx !== -1) {
      list[idx].messages.push({
        author: isIntern ? "Tú" : "Supervisor R&D",
        role: isIntern ? "pasante" : "supervisor",
        text,
        time: "Ahora",
        isIntern,
      });
      safeSet(STORAGE_KEYS.FEEDBACKS, list);
      void postLiveAction({
        type: "add_feedback_reply",
        feedbackId,
        text,
        isIntern,
      });
    }
  },

  // Agenda en tiempo real
  getAgenda(): AgendaEvent[] {
    return safeGet<AgendaEvent[]>(STORAGE_KEYS.AGENDA, INITIAL_AGENDA);
  },

  addAgendaEvent(
    input: Omit<AgendaEvent, "id" | "createdAt">
  ): AgendaEvent {
    const agenda = this.getAgenda();
    const newEvent: AgendaEvent = {
      ...input,
      id: `ag-${Date.now()}`,
      createdAt: Date.now(),
    };
    const next = [...agenda, newEvent];
    safeSet(STORAGE_KEYS.AGENDA, next);
    void postLiveAction({ type: "upsert_agenda_event", event: newEvent });
    return newEvent;
  },

  toggleAgendaEvent(eventId: string): void {
    const agenda = this.getAgenda();
    const next = agenda.map((ev) =>
      ev.id === eventId ? { ...ev, completed: !ev.completed } : ev
    );
    safeSet(STORAGE_KEYS.AGENDA, next);
    void postLiveAction({ type: "toggle_agenda_event", eventId });
  },

  deleteAgendaEvent(eventId: string): void {
    const agenda = this.getAgenda();
    const next = agenda.filter((ev) => ev.id !== eventId);
    safeSet(STORAGE_KEYS.AGENDA, next);
    void postLiveAction({ type: "delete_agenda_event", eventId });
  },

  bookMentorship(
    dayLabel: string,
    time: string,
    topic: string,
    department = "Research and Developer",
    authorName = "Pasante",
    authorEmail = ""
  ): AgendaEvent {
    const today = new Date();
    const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(
      2,
      "0"
    )}-${String(today.getDate()).padStart(2, "0")}`;
    return this.addAgendaEvent({
      date,
      dayLabel,
      time,
      title: topic.trim() ? `Mentoría: ${topic.trim()}` : "Mentoría técnica",
      type: "mentoria",
      department,
      authorName,
      authorEmail,
      authorRole: "pasante",
    });
  },

  // Ranking
  getRanking(): RankingEntry[] {
    const pasantes = this.getPasantes();
    const sorted = [...pasantes].sort((a, b) => b.points - a.points);
    return sorted.map((p, index) => ({
      rank: index + 1,
      name: p.name,
      email: p.email,
      modulesText: `${p.modulesCompleted}/${p.totalModules}`,
      streakText: `${p.streakDays} días`,
      points: p.points,
      avatar: p.name.charAt(0).toUpperCase(),
    }));
  },

  // Super Admins
  getSuperAdmins(): SuperAdminUser[] {
    return safeGet<SuperAdminUser[]>(
      STORAGE_KEYS.SUPER_ADMINS,
      INITIAL_SUPER_ADMINS
    );
  },

  // Capital Humano: Asistencia, Códigos, Ausencias y Buzón
  getAttendanceConfig(): AttendanceConfig {
    return safeGet<AttendanceConfig>(
      STORAGE_KEYS.ATTENDANCE_CONFIG,
      INITIAL_ATTENDANCE_CONFIG
    );
  },

  updateAttendanceConfig(config: AttendanceConfig): void {
    const stamped: AttendanceConfig = {
      ...config,
      updatedAt: Date.now(),
    };
    safeSet(STORAGE_KEYS.ATTENDANCE_CONFIG, stamped);
    void postLiveAction({ type: "update_attendance_config", config: stamped });
  },

  getAttendanceCodes(): AttendanceDailyCode[] {
    return safeGet<AttendanceDailyCode[]>(
      STORAGE_KEYS.ATTENDANCE_CODES,
      INITIAL_ATTENDANCE_CODES
    );
  },

  regenerateAttendanceCode(
    date: string,
    shift: AttendanceShift,
    generatedBy: string
  ): void {
    void postLiveAction({
      type: "regenerate_attendance_code",
      date,
      shift,
      generatedBy,
    });
  },

  getAttendanceRecords(): AttendanceRecord[] {
    return safeGet<AttendanceRecord[]>(
      STORAGE_KEYS.ATTENDANCE_RECORDS,
      INITIAL_ATTENDANCE_RECORDS
    );
  },

  recordAttendance(
    input: Omit<AttendanceRecord, "id" | "createdAt">
  ): AttendanceRecord {
    const records = this.getAttendanceRecords();
    const record: AttendanceRecord = {
      ...input,
      id: `att-${Date.now()}`,
      createdAt: Date.now(),
    };
    const next = [
      record,
      ...records.filter(
        (r) =>
          !(
            r.date === record.date &&
            r.shift === record.shift &&
            r.userEmail.toLowerCase() === record.userEmail.toLowerCase()
          )
      ),
    ];
    safeSet(STORAGE_KEYS.ATTENDANCE_RECORDS, next);
    void postLiveAction({ type: "record_attendance", record });
    return record;
  },

  getAbsences(): AbsenceReport[] {
    return safeGet<AbsenceReport[]>(STORAGE_KEYS.ABSENCES, INITIAL_ABSENCES);
  },

  submitAbsence(
    input: Omit<AbsenceReport, "id" | "status" | "createdAt">
  ): AbsenceReport {
    const list = this.getAbsences();
    const absence: AbsenceReport = {
      ...input,
      id: `abs-${Date.now()}`,
      status: "pendiente",
      createdAt: Date.now(),
    };
    safeSet(STORAGE_KEYS.ABSENCES, [absence, ...list]);
    void postLiveAction({ type: "submit_absence", absence });
    return absence;
  },

  updateAbsenceStatus(absenceId: string, status: AbsenceReport["status"]): void {
    const list = this.getAbsences().map((a) =>
      a.id === absenceId ? { ...a, status } : a
    );
    safeSet(STORAGE_KEYS.ABSENCES, list);
    void postLiveAction({ type: "update_absence_status", absenceId, status });
  },

  getSuggestions(): SuggestionMailboxItem[] {
    return safeGet<SuggestionMailboxItem[]>(
      STORAGE_KEYS.SUGGESTIONS,
      INITIAL_SUGGESTIONS
    );
  },

  submitSuggestion(
    input: Omit<SuggestionMailboxItem, "id" | "status" | "createdAt">
  ): SuggestionMailboxItem {
    const list = this.getSuggestions();
    const item: SuggestionMailboxItem = {
      ...input,
      id: `sug-${Date.now()}`,
      status: "nuevo",
      createdAt: Date.now(),
    };
    safeSet(STORAGE_KEYS.SUGGESTIONS, [item, ...list]);
    void postLiveAction({ type: "submit_suggestion", item });
    return item;
  },

  updateSuggestionStatus(
    suggestionId: string,
    status: SuggestionMailboxItem["status"]
  ): void {
    const list = this.getSuggestions().map((s) =>
      s.id === suggestionId ? { ...s, status } : s
    );
    safeSet(STORAGE_KEYS.SUGGESTIONS, list);
    void postLiveAction({
      type: "update_suggestion_status",
      suggestionId,
      status,
    });
  },

  // Horarios especiales y permisos otorgados por Capital Humano
  getSpecialSchedules(): SpecialScheduleGrant[] {
    return safeGet<SpecialScheduleGrant[]>(
      STORAGE_KEYS.SPECIAL_SCHEDULES,
      INITIAL_SPECIAL_SCHEDULES
    );
  },

  getActiveSpecialGrantsForUser(
    email: string,
    dateStr: string,
    shift?: AttendanceShift
  ): SpecialScheduleGrant[] {
    const clean = (email || "").trim().toLowerCase();
    if (!clean) return [];
    return this.getSpecialSchedules().filter((g) => {
      if (!g.active) return false;
      const t = (g.targetEmail || "").trim().toLowerCase();
      if (t !== "all" && t !== clean) return false;
      if (dateStr < g.startDate || dateStr > g.endDate) return false;
      if (shift && g.shift !== "both" && g.shift !== shift) return false;
      return true;
    });
  },

  upsertSpecialSchedule(
    input: Omit<SpecialScheduleGrant, "id" | "createdAt"> & { id?: string }
  ): SpecialScheduleGrant {
    const list = this.getSpecialSchedules();
    const existing = input.id ? list.find((g) => g.id === input.id) : null;
    const grant: SpecialScheduleGrant = {
      ...input,
      id: existing?.id || input.id || createUniqueId("esp"),
      createdAt: existing?.createdAt || Date.now(),
    };
    const next = existing
      ? list.map((g) => (g.id === grant.id ? grant : g))
      : [grant, ...list];
    safeSet(STORAGE_KEYS.SPECIAL_SCHEDULES, next);
    void postLiveAction({ type: "upsert_special_schedule", grant });
    return grant;
  },

  toggleSpecialSchedule(grantId: string): void {
    const next = this.getSpecialSchedules().map((g) =>
      g.id === grantId ? { ...g, active: !g.active } : g
    );
    safeSet(STORAGE_KEYS.SPECIAL_SCHEDULES, next);
    void postLiveAction({ type: "toggle_special_schedule", grantId });
  },

  deleteSpecialSchedule(grantId: string): void {
    const next = this.getSpecialSchedules().filter((g) => g.id !== grantId);
    safeSet(STORAGE_KEYS.SPECIAL_SCHEDULES, next);
    void postLiveAction({ type: "delete_special_schedule", grantId });
  },

  // Licitaciones y Notificaciones (Relaciones Corporativas)
  getLicitaciones(): LicitacionItem[] {
    return safeGet<LicitacionItem[]>(
      STORAGE_KEYS.LICITACIONES,
      INITIAL_LICITACIONES
    );
  },

  getWebmailSyncStatus(): WebmailSyncStatus {
    return safeGet<WebmailSyncStatus>(
      STORAGE_KEYS.WEBMAIL_SYNC_STATUS,
      INITIAL_WEBMAIL_SYNC_STATUS
    );
  },

  upsertLicitacion(item: LicitacionItem): void {
    const list = this.getLicitaciones();
    const exists = list.some((l) => l.id === item.id);
    const next = exists
      ? list.map((l) => (l.id === item.id ? item : l))
      : [item, ...list];
    safeSet(STORAGE_KEYS.LICITACIONES, next);
    void postLiveAction({ type: "upsert_licitacion", item });
  },

  approveLicitacionAlert(
    licitacionId: string,
    approvedByName: string,
    approvedByEmail: string
  ): void {
    const now = Date.now();
    const next = this.getLicitaciones().map((item) =>
      item.id === licitacionId
        ? {
            ...item,
            alertPendingApproval: false,
            alertApprovedByName: approvedByName,
            alertApprovedByEmail: approvedByEmail,
            alertApprovedAt: now,
            updatedAt: now,
          }
        : item
    );
    safeSet(STORAGE_KEYS.LICITACIONES, next);
    void postLiveAction({
      type: "approve_licitacion_alert",
      licitacionId,
      approvedByName,
      approvedByEmail,
    });
  },

  claimLicitacionSubfase(
    licitacionId: string,
    subfaseId: string,
    userEmail: string,
    userName: string
  ): void {
    const now = Date.now();
    const next = this.getLicitaciones().map((item) => {
      if (item.id !== licitacionId) return item;
      const nextSubfases = (item.subfases || []).map((sf) => {
        if (sf.id !== subfaseId) return sf;
        if (
          sf.assignedToEmail &&
          sf.assignedToEmail.toLowerCase() !== userEmail.toLowerCase()
        ) {
          return sf;
        }
        return {
          ...sf,
          assignedToEmail: userEmail,
          assignedToName: userName,
          assignedByName: userName,
          assignedAt: sf.assignedAt || now,
        };
      });
      const nextStatus: LicitacionStatus =
        nextSubfases.length > 0 && nextSubfases.every((s) => s.done)
          ? "cerrada"
          : nextSubfases.some((s) => Boolean(s.assignedToEmail) || s.done)
          ? "en_gestion"
          : "sin_asignar";
      return {
        ...item,
        status: nextStatus,
        subfases: nextSubfases,
        updatedAt: now,
      };
    });
    safeSet(STORAGE_KEYS.LICITACIONES, next);
    void postLiveAction({
      type: "claim_licitacion_subfase",
      licitacionId,
      subfaseId,
      userEmail,
      userName,
    });
  },

  assignLicitacionSubfase(
    licitacionId: string,
    subfaseId: string,
    targetEmail: string,
    targetName: string,
    assignedByName: string
  ): void {
    const now = Date.now();
    const isClearing = !targetEmail;
    const next = this.getLicitaciones().map((item) => {
      if (item.id !== licitacionId) return item;
      const nextSubfases = (item.subfases || []).map((sf) => {
        if (sf.id !== subfaseId) return sf;
        return {
          ...sf,
          assignedToEmail: isClearing ? undefined : targetEmail,
          assignedToName: isClearing ? undefined : targetName,
          assignedByName: isClearing ? undefined : assignedByName,
          assignedAt: isClearing ? undefined : now,
        };
      });
      const nextStatus: LicitacionStatus =
        nextSubfases.length > 0 && nextSubfases.every((s) => s.done)
          ? "cerrada"
          : nextSubfases.some((s) => Boolean(s.assignedToEmail) || s.done)
          ? "en_gestion"
          : "sin_asignar";
      return {
        ...item,
        status: nextStatus,
        subfases: nextSubfases,
        updatedAt: now,
      };
    });
    safeSet(STORAGE_KEYS.LICITACIONES, next);
    void postLiveAction({
      type: "assign_licitacion_subfase",
      licitacionId,
      subfaseId,
      targetEmail,
      targetName,
      assignedByName,
    });
  },

  toggleLicitacionSubfase(
    licitacionId: string,
    subfaseId: string,
    userName: string
  ): void {
    const now = Date.now();
    const next = this.getLicitaciones().map((item) => {
      if (item.id !== licitacionId) return item;
      const nextSubfases = (item.subfases || []).map((sf) => {
        if (sf.id !== subfaseId) return sf;
        const nextDone = !sf.done;
        return {
          ...sf,
          done: nextDone,
          completedAt: nextDone ? now : undefined,
          completedBy: nextDone ? userName : undefined,
        };
      });
      const nextStatus: LicitacionStatus =
        nextSubfases.length > 0 && nextSubfases.every((s) => s.done)
          ? "cerrada"
          : nextSubfases.some((s) => Boolean(s.assignedToEmail) || s.done)
          ? "en_gestion"
          : "sin_asignar";
      return {
        ...item,
        status: nextStatus,
        subfases: nextSubfases,
        updatedAt: now,
      };
    });
    safeSet(STORAGE_KEYS.LICITACIONES, next);
    void postLiveAction({
      type: "toggle_licitacion_subfase",
      licitacionId,
      subfaseId,
      userName,
    });
  },

  addLicitacionSubfase(
    licitacionId: string,
    subfase: LicitacionSubfase
  ): void {
    const next = this.getLicitaciones().map((item) =>
      item.id === licitacionId
        ? {
            ...item,
            status:
              item.status === "cerrada"
                ? ("en_gestion" as const)
                : item.status,
            subfases: [...(item.subfases || []), subfase],
            updatedAt: Date.now(),
          }
        : item
    );
    safeSet(STORAGE_KEYS.LICITACIONES, next);
    void postLiveAction({
      type: "add_licitacion_subfase",
      licitacionId,
      subfase,
    });
  },

  deleteLicitacion(licitacionId: string): void {
    const next = this.getLicitaciones().filter((l) => l.id !== licitacionId);
    safeSet(STORAGE_KEYS.LICITACIONES, next);
    void postLiveAction({ type: "delete_licitacion", licitacionId });
  },

  // Políticas de privacidad e incidentes (accesible para toda la plataforma)
  getPolicyDocuments(): PolicyDocumentItem[] {
    const list = safeGet<PolicyDocumentItem[]>(
      STORAGE_KEYS.POLICY_DOCUMENTS,
      INITIAL_POLICY_DOCUMENTS
    );
    return Array.isArray(list) && list.length > 0
      ? list
      : INITIAL_POLICY_DOCUMENTS;
  },

  upsertPolicyDocument(doc: PolicyDocumentItem): void {
    const current = this.getPolicyDocuments();
    const exists = current.some((d) => d.id === doc.id);
    const updatedDoc: PolicyDocumentItem = {
      ...doc,
      updatedAt: Date.now(),
    };
    const next = exists
      ? current.map((d) => (d.id === doc.id ? updatedDoc : d))
      : [...current, updatedDoc];
    safeSet(STORAGE_KEYS.POLICY_DOCUMENTS, next);
    void postLiveAction({ type: "upsert_policy_document", doc: updatedDoc });
  },

  deletePolicyDocument(docId: string): void {
    if (docId === "pol-privacidad" || docId === "pol-incidentes") return;
    const next = this.getPolicyDocuments().filter((d) => d.id !== docId);
    safeSet(STORAGE_KEYS.POLICY_DOCUMENTS, next);
    void postLiveAction({ type: "delete_policy_document", docId });
  },

  // Historial y métricas de Zoom (reunión estática 81037616585)
  getZoomSegments(): ZoomParticipantSegment[] {
    const list = safeGet<ZoomParticipantSegment[]>(
      STORAGE_KEYS.ZOOM_SEGMENTS,
      []
    );
    return Array.isArray(list) ? list : [];
  },

  upsertZoomSegments(
    segments: ZoomParticipantSegment[],
    replaceSource?: "zoom_api" | "zoom_csv"
  ): void {
    const current = this.getZoomSegments();
    const base = replaceSource
      ? current.filter((s) => s.source !== replaceSource)
      : [...current];
    const byId = new Map<string, ZoomParticipantSegment>();
    for (const seg of base) byId.set(seg.id, seg);
    for (const seg of segments) byId.set(seg.id, seg);
    const next = Array.from(byId.values())
      .sort((a, b) => b.joinTimeMs - a.joinTimeMs)
      .slice(0, 3000);
    safeSet(STORAGE_KEYS.ZOOM_SEGMENTS, next);
    void postLiveAction({
      type: "upsert_zoom_segments",
      segments,
      replaceSource,
    });
  },

  getZoomSyncStatus(): ZoomSyncStatus {
    return safeGet<ZoomSyncStatus>(
      STORAGE_KEYS.ZOOM_SYNC_STATUS,
      INITIAL_ZOOM_SYNC_STATUS
    );
  },

  getZoomPersonAliases(): Record<string, string> {
    const map = safeGet<Record<string, string>>(
      STORAGE_KEYS.ZOOM_PERSON_ALIASES,
      {}
    );
    return map && typeof map === "object" ? map : {};
  },

  setZoomPersonAlias(normalizedZoomName: string, pasanteEmail: string): void {
    const current = { ...this.getZoomPersonAliases() };
    if (!pasanteEmail) {
      delete current[normalizedZoomName];
    } else {
      current[normalizedZoomName] = pasanteEmail;
    }
    safeSet(STORAGE_KEYS.ZOOM_PERSON_ALIASES, current);
    void postLiveAction({
      type: "set_zoom_person_alias",
      normalizedZoomName,
      pasanteEmail,
    });
  },

  // Ruleta de Sesión de Control (Capital Humano)
  getControlWheelHistory(): ControlWheelEntry[] {
    const list = safeGet<ControlWheelEntry[]>(
      STORAGE_KEYS.CONTROL_WHEEL_HISTORY,
      []
    );
    return Array.isArray(list) ? list : [];
  },

  getControlWheelCycle(): number {
    const n = safeGet<number>(STORAGE_KEYS.CONTROL_WHEEL_CYCLE, 1);
    return typeof n === "number" && n >= 1 ? n : 1;
  },

  addControlWheelEntry(entry: ControlWheelEntry, nextCycle?: number): void {
    const current = this.getControlWheelHistory().map((prev) =>
      prev.date === entry.date &&
      prev.shift === entry.shift &&
      prev.excused &&
      !prev.replacedByName
        ? { ...prev, replacedByName: entry.personName }
        : prev
    );
    const next = [entry, ...current.filter((x) => x.id !== entry.id)].slice(
      0,
      500
    );
    safeSet(STORAGE_KEYS.CONTROL_WHEEL_HISTORY, next);
    if (typeof nextCycle === "number" && nextCycle >= 1) {
      safeSet(STORAGE_KEYS.CONTROL_WHEEL_CYCLE, nextCycle);
    }
    void postLiveAction({
      type: "add_control_wheel_entry",
      entry,
      nextCycle,
    });
  },

  excuseControlWheelEntry(
    entryId: string,
    reason: string,
    excusedByName: string
  ): void {
    const next = this.getControlWheelHistory().map((item) =>
      item.id === entryId
        ? {
            ...item,
            excused: true,
            excuseReason: reason,
            excusedAt: Date.now(),
            excusedByName,
          }
        : item
    );
    safeSet(STORAGE_KEYS.CONTROL_WHEEL_HISTORY, next);
    void postLiveAction({
      type: "excuse_control_wheel_entry",
      entryId,
      reason,
      excusedByName,
    });
  },

  resetControlWheelCycle(): void {
    const next = this.getControlWheelCycle() + 1;
    safeSet(STORAGE_KEYS.CONTROL_WHEEL_CYCLE, next);
    void postLiveAction({ type: "reset_control_wheel_cycle" });
  },

  getControlWheelNotes(): ControlWheelNote[] {
    const list = safeGet<ControlWheelNote[]>(
      STORAGE_KEYS.CONTROL_WHEEL_NOTES,
      []
    );
    return Array.isArray(list) ? list : [];
  },

  addControlWheelNote(note: ControlWheelNote): void {
    const current = this.getControlWheelNotes();
    const next = [note, ...current.filter((n) => n.id !== note.id)].slice(
      0,
      100
    );
    safeSet(STORAGE_KEYS.CONTROL_WHEEL_NOTES, next);
    void postLiveAction({ type: "add_control_wheel_note", note });
  },

  deleteControlWheelNote(noteId: string): void {
    const next = this.getControlWheelNotes().filter((n) => n.id !== noteId);
    safeSet(STORAGE_KEYS.CONTROL_WHEEL_NOTES, next);
    void postLiveAction({ type: "delete_control_wheel_note", noteId });
  },

  // Feedback de la plataforma (para todos) -> Respuestas exclusivas R&D
  getPlatformFeedbacks(): PlatformFeedbackItem[] {
    const list = safeGet<PlatformFeedbackItem[]>(
      STORAGE_KEYS.PLATFORM_FEEDBACKS,
      []
    );
    return Array.isArray(list) ? list : [];
  },

  submitPlatformFeedback(item: PlatformFeedbackItem): void {
    const next = [
      item,
      ...this.getPlatformFeedbacks().filter((x) => x.id !== item.id),
    ].slice(0, 300);
    safeSet(STORAGE_KEYS.PLATFORM_FEEDBACKS, next);
    void postLiveAction({ type: "submit_platform_feedback", item });
  },

  approvePlatformFeedbackAlert(
    feedbackId: string,
    approvedByName: string
  ): void {
    const next = this.getPlatformFeedbacks().map((f) =>
      f.id === feedbackId
        ? {
            ...f,
            alertPendingApproval: false,
            alertApprovedByName: approvedByName,
            alertApprovedAt: Date.now(),
          }
        : f
    );
    safeSet(STORAGE_KEYS.PLATFORM_FEEDBACKS, next);
    void postLiveAction({
      type: "approve_platform_feedback_alert",
      feedbackId,
      approvedByName,
    });
  },

  updatePlatformFeedbackStatus(
    feedbackId: string,
    status: PlatformFeedbackStatus,
    reviewedByName: string
  ): void {
    const next = this.getPlatformFeedbacks().map((f) =>
      f.id === feedbackId
        ? {
            ...f,
            status,
            alertPendingApproval: false,
            reviewedByName,
            reviewedAt: Date.now(),
          }
        : f
    );
    safeSet(STORAGE_KEYS.PLATFORM_FEEDBACKS, next);
    void postLiveAction({
      type: "update_platform_feedback_status",
      feedbackId,
      status,
      reviewedByName,
    });
  },

  deletePlatformFeedback(feedbackId: string): void {
    const next = this.getPlatformFeedbacks().filter((f) => f.id !== feedbackId);
    safeSet(STORAGE_KEYS.PLATFORM_FEEDBACKS, next);
    void postLiveAction({ type: "delete_platform_feedback", feedbackId });
  },

  getTrelloProjects(): TrelloProject[] {
    const list = safeGet<TrelloProject[]>(
      STORAGE_KEYS.TRELLO_PROJECTS,
      INITIAL_TRELLO_PROJECTS
    );
    return list.length > 0 ? list : INITIAL_TRELLO_PROJECTS;
  },

  getTrelloCards(): TrelloCard[] {
    return safeGet<TrelloCard[]>(STORAGE_KEYS.TRELLO_CARDS, INITIAL_TRELLO_CARDS);
  },

  saveTrelloBoard(projects: TrelloProject[], cards: TrelloCard[]): void {
    safeSet(STORAGE_KEYS.TRELLO_PROJECTS, projects);
    safeSet(STORAGE_KEYS.TRELLO_CARDS, cards);
    void postLiveAction({ type: "sync_trello_board", projects, cards });
  },
};
