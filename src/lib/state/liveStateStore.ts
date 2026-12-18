import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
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
  ALL_DEPARTMENTS_SECTOR,
  isAllDepartmentsSector,
  isFixedIngenierosEmail,
  isGlobalSupervisorEmail,
  LeaderUser,
  LicitacionItem,
  LicitacionStatus,
  LicitacionSubfase,
  LiveAppState,
  mergePasanteProgress,
  ModuleOverrideData,
  normalizeFixedDepartment,
  PasanteActivityLog,
  PasanteOnboardingProgress,
  PasanteSessionLog,
  PasanteTask,
  PasanteUser,
  PlatformFeedbackItem,
  PlatformFeedbackStatus,
  PolicyDocumentItem,
  SpecialScheduleGrant,
  SuggestionMailboxItem,
  TrelloCard,
  TrelloProject,
  WebmailSyncStatus,
  ZoomParticipantSegment,
  ZoomSyncStatus,
} from "@/src/services/adminTypes";
import { getCostaRicaNow } from "@/src/lib/time/costaRicaTime";

function resolveStateFilePath(): { filePath: string; writableDir: boolean } {
  const localPath = path.join(process.cwd(), ".deinsa-live-state.json");
  try {
    fs.accessSync(process.cwd(), fs.constants.W_OK);
    return { filePath: localPath, writableDir: true };
  } catch {
    return {
      filePath: path.join(os.tmpdir(), ".deinsa-live-state.json"),
      writableDir: true,
    };
  }
}

const { filePath: STATE_FILE, writableDir: STATE_DIR_WRITABLE } =
  resolveStateFilePath();

declare global {
  var __deinsaLiveState: LiveAppState | undefined;
  var __deinsaLiveStateHadDiskFile: boolean | undefined;
  var __deinsaMutationQueue: Promise<unknown> | undefined;
  var __deinsaStorageError: string | undefined;
  var __deinsaSupabaseVerified: boolean | undefined;
  var __deinsaTableMissingAt: number | undefined;
  var __deinsaBucketReady: boolean | undefined;
}

export type StorageBackendMode = "supabase" | "local-file" | "vercel-ephemeral";

export function getStorageHealth(): {
  backend: StorageBackendMode;
  supabaseConfigured: boolean;
  supabaseConnected: boolean;
  error: string | null;
} {
  const cfg = getSupabaseRestConfig();
  const isEphemeral = Boolean(
    process.env.VERCEL || !STATE_DIR_WRITABLE || STATE_FILE.startsWith(os.tmpdir())
  );
  if (cfg && globalThis.__deinsaSupabaseVerified) {
    return {
      backend: "supabase",
      supabaseConfigured: true,
      supabaseConnected: true,
      error: null,
    };
  }
  return {
    backend: isEphemeral ? "vercel-ephemeral" : "local-file",
    supabaseConfigured: Boolean(cfg),
    supabaseConnected: Boolean(cfg && globalThis.__deinsaSupabaseVerified),
    error: globalThis.__deinsaStorageError || (!cfg && isEphemeral ? "supabase_not_configured" : null),
  };
}

function makeUniqueId(prefix: string): string {
  return `${prefix}-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
}

function enqueueServerMutation<T>(task: () => Promise<T>): Promise<T> {
  const prev = globalThis.__deinsaMutationQueue ?? Promise.resolve();
  const next = prev.then(task, task);
  globalThis.__deinsaMutationQueue = next.catch(() => {});
  return next;
}

function createSecretLeaderPasante(): PasanteUser {
  return {
    id: "pas-ingenieros2026",
    name: "Equipo Ingenieros R&D Deinsa",
    email: "ingenieros2026@gmail.com",
    role: "pasante",
    status: "activo",
    department: "Research and Developer",
    project: "Plataforma Onboarding",
    rejectedDepartments: [],
    modulesCompleted: 8,
    totalModules: 8,
    streakDays: 8,
    badgesCount: 8,
    points: 490,
    lastActivity: "Certificación completada (8/8 módulos)",
    lastConnection: "En línea",
    connectedToday: true,
    lastSeenAt: Date.now(),
    avatarColor: "bg-[#F05A28] text-white",
    currentModuleTitle: "IA (Gemini Studio)",
    overallPercent: 100,
    moduleRoute: [
      { id: "1", title: "GitHub", status: "Aprobado" },
      { id: "2", title: "React / Next.js", status: "Aprobado" },
      { id: "3", title: "Node.js / Express", status: "Aprobado" },
      { id: "4", title: "Supabase / Firebase", status: "Aprobado" },
      { id: "5", title: "Notion", status: "Aprobado" },
      { id: "6", title: "Make", status: "Aprobado" },
      { id: "7", title: "n8n", status: "Aprobado" },
      { id: "8", title: "IA (Gemini Studio)", status: "Aprobado" },
    ],
  };
}

function ensureSecretLeaderPasante(state: LiveAppState): boolean {
  const existing = state.pasantes.find((p) => isFixedIngenierosEmail(p.email));
  if (!existing) {
    state.pasantes.unshift(createSecretLeaderPasante());
    return true;
  }
  let changed = false;
  if (existing.status !== "activo") {
    existing.status = "activo";
    changed = true;
  }
  const normalizedDept = normalizeFixedDepartment(existing.department);
  if (!normalizedDept || normalizedDept === "Sin asignar") {
    existing.department = "Research and Developer";
    changed = true;
  } else if (normalizedDept !== existing.department) {
    existing.department = normalizedDept;
    changed = true;
  }
  if (!existing.project || existing.project === "Sin asignar") {
    existing.project = "Plataforma Onboarding";
    changed = true;
  }
  if (existing.modulesCompleted < 8) {
    const fixed = createSecretLeaderPasante();
    existing.modulesCompleted = fixed.modulesCompleted;
    existing.totalModules = fixed.totalModules;
    existing.overallPercent = fixed.overallPercent;
    existing.badgesCount = fixed.badgesCount;
    existing.moduleRoute = fixed.moduleRoute;
    existing.currentModuleTitle = fixed.currentModuleTitle;
    changed = true;
  }
  return changed;
}

function ensureGlobalSupervisorLeader(state: LiveAppState): boolean {
  const existing = state.leaders.find((l) => isGlobalSupervisorEmail(l.email));
  if (!existing) {
    state.leaders.unshift(structuredClone(INITIAL_LEADERS[0]));
    return true;
  }
  let changed = false;
  if (existing.status !== "activo") {
    existing.status = "activo";
    changed = true;
  }
  if (!isAllDepartmentsSector(existing.sector)) {
    existing.sector = ALL_DEPARTMENTS_SECTOR;
    changed = true;
  }
  return changed;
}

function deriveDailyCode(dateStr: string, shift: AttendanceShift): string {
  const hash = crypto
    .createHash("sha256")
    .update(`${dateStr}:${shift}:deinsa-lap-attendance-v1`)
    .digest();
  const num = (hash.readUInt32BE(0) % 900000) + 100000;
  return String(num);
}

function randomSixDigitCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

function ensureDailyAttendanceDefaults(state: LiveAppState): boolean {
  let changed = false;
  if (!state.attendanceConfig) {
    state.attendanceConfig = structuredClone(INITIAL_ATTENDANCE_CONFIG);
    changed = true;
  }
  if (!Array.isArray(state.attendanceCodes)) {
    state.attendanceCodes = [];
    changed = true;
  }
  if (!Array.isArray(state.attendanceRecords)) {
    state.attendanceRecords = [];
    changed = true;
  }
  if (!Array.isArray(state.absences)) {
    state.absences = [];
    changed = true;
  }
  if (!Array.isArray(state.suggestions)) {
    state.suggestions = [];
    changed = true;
  }
  if (!Array.isArray(state.specialSchedules)) {
    state.specialSchedules = [];
    changed = true;
  }
  if (!Array.isArray(state.licitaciones)) {
    state.licitaciones = [];
    changed = true;
  }
  if (
    !state.splitStorageMigrated &&
    (!Array.isArray(state.policyDocuments) || state.policyDocuments.length === 0)
  ) {
    state.policyDocuments = structuredClone(INITIAL_POLICY_DOCUMENTS);
    changed = true;
  } else if (!Array.isArray(state.policyDocuments)) {
    state.policyDocuments = [];
    changed = true;
  }
  if (!state.webmailSyncStatus) {
    state.webmailSyncStatus = structuredClone(INITIAL_WEBMAIL_SYNC_STATUS);
    changed = true;
  }
  if (!state.zoomSyncStatus) {
    state.zoomSyncStatus = structuredClone(INITIAL_ZOOM_SYNC_STATUS);
    changed = true;
  }
  if (!Array.isArray(state.zoomSegments)) {
    state.zoomSegments = [];
    changed = true;
  }
  if (!state.zoomPersonAliases) {
    state.zoomPersonAliases = {};
    changed = true;
  }
  if (!Array.isArray(state.controlWheelHistory)) {
    state.controlWheelHistory = [];
    changed = true;
  }
  if (!Array.isArray(state.platformFeedbacks)) {
    state.platformFeedbacks = [];
    changed = true;
  }
  if (!Array.isArray(state.trelloProjects) || state.trelloProjects.length === 0) {
    state.trelloProjects = structuredClone(INITIAL_TRELLO_PROJECTS);
    changed = true;
  }
  if (!Array.isArray(state.trelloCards)) {
    state.trelloCards = structuredClone(INITIAL_TRELLO_CARDS);
    changed = true;
  }
  if (typeof state.controlWheelCycle !== "number" || state.controlWheelCycle < 1) {
    state.controlWheelCycle = 1;
    changed = true;
  }

  // Mantener únicamente los 4 departamentos fijos configurados
  const targetDepts = [...INITIAL_DEPARTMENTS];
  const deptsMismatch =
    !Array.isArray(state.departments) ||
    state.departments.length !== targetDepts.length ||
    targetDepts.some((d, i) => state.departments[i] !== d);
  if (deptsMismatch) {
    state.departments = targetDepts;
    changed = true;
  }

  for (const p of state.pasantes) {
    const norm = normalizeFixedDepartment(p.department);
    if (norm && norm !== p.department) {
      p.department = norm;
      changed = true;
    }
    if (Array.isArray(p.rejectedDepartments) && p.rejectedDepartments.length > 0) {
      const nextRej = Array.from(
        new Set(p.rejectedDepartments.map((d) => normalizeFixedDepartment(d)).filter(Boolean))
      );
      if (JSON.stringify(nextRej) !== JSON.stringify(p.rejectedDepartments)) {
        p.rejectedDepartments = nextRej;
        changed = true;
      }
    }
  }
  for (const l of state.leaders) {
    const norm = normalizeFixedDepartment(l.sector);
    if (norm && norm !== l.sector) {
      l.sector = norm;
      changed = true;
    }
  }

  // Evitar duplicación: quien sea Líder no debe figurar en lista de Pasantes
  const leaderEmails = new Set(
    state.leaders.map((l) => l.email.trim().toLowerCase())
  );
  const filteredPasantes = state.pasantes.filter(
    (p) =>
      isFixedIngenierosEmail(p.email) ||
      !leaderEmails.has(p.email.trim().toLowerCase())
  );
  if (filteredPasantes.length !== state.pasantes.length) {
    state.pasantes = filteredPasantes;
    changed = true;
  }

  const todayCR = getCostaRicaNow().dateStr;
  for (const shift of ["morning", "afternoon"] as AttendanceShift[]) {
    const exists = state.attendanceCodes.some(
      (c) => c.date === todayCR && c.shift === shift
    );
    if (!exists) {
      state.attendanceCodes.push({
        date: todayCR,
        shift,
        code: deriveDailyCode(todayCR, shift),
        generatedAt: 0,
        generatedBy: "Sistema automático",
      });
      changed = true;
    }
  }
  return changed;
}

function createInitialState(): LiveAppState {
  const initial: LiveAppState = {
    version: 1,
    updatedAt: Date.now(),
    departments: [...INITIAL_DEPARTMENTS],
    pasantes: structuredClone(INITIAL_PASANTES),
    leaders: structuredClone(INITIAL_LEADERS),
    superAdmins: structuredClone(INITIAL_SUPER_ADMINS),
    modules: structuredClone(INITIAL_MODULES),
    moduleOverrides: {},
    chatMessages: structuredClone(INITIAL_CHAT_MESSAGES),
    tasks: structuredClone(INITIAL_TASKS),
    feedbacks: structuredClone(INITIAL_FEEDBACKS),
    agenda: structuredClone(INITIAL_AGENDA),
    attendanceConfig: structuredClone(INITIAL_ATTENDANCE_CONFIG),
    attendanceCodes: structuredClone(INITIAL_ATTENDANCE_CODES),
    attendanceRecords: structuredClone(INITIAL_ATTENDANCE_RECORDS),
    absences: structuredClone(INITIAL_ABSENCES),
    suggestions: structuredClone(INITIAL_SUGGESTIONS),
    specialSchedules: structuredClone(INITIAL_SPECIAL_SCHEDULES),
    licitaciones: structuredClone(INITIAL_LICITACIONES),
    webmailSyncStatus: structuredClone(INITIAL_WEBMAIL_SYNC_STATUS),
    policyDocuments: structuredClone(INITIAL_POLICY_DOCUMENTS),
    zoomSegments: [],
    zoomSyncStatus: structuredClone(INITIAL_ZOOM_SYNC_STATUS),
    zoomPersonAliases: {},
    controlWheelHistory: [],
    controlWheelCycle: 1,
    controlWheelNotes: [],
    platformFeedbacks: [],
    trelloProjects: structuredClone(INITIAL_TRELLO_PROJECTS),
    trelloCards: structuredClone(INITIAL_TRELLO_CARDS),
  };
  ensureSecretLeaderPasante(initial);
  ensureGlobalSupervisorLeader(initial);
  ensureDailyAttendanceDefaults(initial);
  return initial;
}

export function getLiveState(): LiveAppState {
  if (globalThis.__deinsaLiveState) {
    // Solo reiniciar si un archivo existente en disco fue eliminado manualmente en desarrollo local
    if (
      STATE_DIR_WRITABLE &&
      globalThis.__deinsaLiveStateHadDiskFile &&
      !fs.existsSync(STATE_FILE)
    ) {
      globalThis.__deinsaLiveState = createInitialState();
      persistState(globalThis.__deinsaLiveState);
    } else if (
      ensureSecretLeaderPasante(globalThis.__deinsaLiveState) ||
      ensureGlobalSupervisorLeader(globalThis.__deinsaLiveState) ||
      ensureDailyAttendanceDefaults(globalThis.__deinsaLiveState)
    ) {
      persistState(globalThis.__deinsaLiveState);
    }
    return globalThis.__deinsaLiveState;
  }

  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, "utf8");
      const parsed = JSON.parse(raw) as Partial<LiveAppState>;
      if (parsed && Array.isArray(parsed.pasantes)) {
        globalThis.__deinsaLiveStateHadDiskFile = true;
        globalThis.__deinsaLiveState = normalizeParsedState(parsed);
        if (
          ensureSecretLeaderPasante(globalThis.__deinsaLiveState) ||
          ensureGlobalSupervisorLeader(globalThis.__deinsaLiveState) ||
          ensureDailyAttendanceDefaults(globalThis.__deinsaLiveState)
        ) {
          persistState(globalThis.__deinsaLiveState);
        }
        return globalThis.__deinsaLiveState;
      }
    }
  } catch {
    // Fallback to fresh initial state
  }

  globalThis.__deinsaLiveState = createInitialState();
  persistState(globalThis.__deinsaLiveState);
  return globalThis.__deinsaLiveState;
}

function normalizeParsedState(parsed: Partial<LiveAppState>): LiveAppState {
  return {
    ...createInitialState(),
    ...parsed,
    departments: [...INITIAL_DEPARTMENTS],
    moduleOverrides: parsed.moduleOverrides || {},
    attendanceConfig: {
      ...structuredClone(INITIAL_ATTENDANCE_CONFIG),
      ...(parsed.attendanceConfig || {}),
    },
    attendanceCodes: Array.isArray(parsed.attendanceCodes)
      ? parsed.attendanceCodes
      : [],
    attendanceRecords: Array.isArray(parsed.attendanceRecords)
      ? parsed.attendanceRecords
      : [],
    absences: Array.isArray(parsed.absences) ? parsed.absences : [],
    suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : [],
    specialSchedules: Array.isArray(parsed.specialSchedules)
      ? parsed.specialSchedules
      : [],
    licitaciones: Array.isArray(parsed.licitaciones)
      ? parsed.licitaciones.filter((l) => l && Array.isArray(l.subfases))
      : [],
    webmailSyncStatus: parsed.webmailSyncStatus
      ? {
          ...structuredClone(INITIAL_WEBMAIL_SYNC_STATUS),
          ...parsed.webmailSyncStatus,
          seenEmailKeys: Array.isArray(parsed.webmailSyncStatus.seenEmailKeys)
            ? parsed.webmailSyncStatus.seenEmailKeys
            : [],
        }
      : structuredClone(INITIAL_WEBMAIL_SYNC_STATUS),
    policyDocuments: parsed.splitStorageMigrated
      ? Array.isArray(parsed.policyDocuments)
        ? parsed.policyDocuments
        : []
      : Array.isArray(parsed.policyDocuments) && parsed.policyDocuments.length > 0
      ? parsed.policyDocuments
      : structuredClone(INITIAL_POLICY_DOCUMENTS),
    zoomSegments: Array.isArray(parsed.zoomSegments)
      ? parsed.zoomSegments
      : [],
    zoomSyncStatus: parsed.zoomSyncStatus
      ? {
          ...structuredClone(INITIAL_ZOOM_SYNC_STATUS),
          ...parsed.zoomSyncStatus,
        }
      : structuredClone(INITIAL_ZOOM_SYNC_STATUS),
    zoomPersonAliases: parsed.zoomPersonAliases || {},
    controlWheelHistory: Array.isArray(parsed.controlWheelHistory)
      ? parsed.controlWheelHistory
      : [],
    controlWheelCycle:
      typeof parsed.controlWheelCycle === "number" && parsed.controlWheelCycle >= 1
        ? parsed.controlWheelCycle
        : 1,
    platformFeedbacks: Array.isArray(parsed.platformFeedbacks)
      ? parsed.platformFeedbacks
      : [],
  };
}

export function resetLiveState(): LiveAppState {
  const next = createInitialState();
  next.lastResetAt = Date.now();
  globalThis.__deinsaLiveState = next;
  persistState(globalThis.__deinsaLiveState);
  return globalThis.__deinsaLiveState;
}

function persistState(state: LiveAppState): void {
  state.version = (state.version || 0) + 1;
  state.updatedAt = Date.now();
  globalThis.__deinsaLiveState = state;
  const serialized = JSON.stringify(state, null, 2);
  const tempFile = `${STATE_FILE}.${process.pid}.${crypto
    .randomBytes(4)
    .toString("hex")}.tmp`;
  try {
    fs.writeFileSync(tempFile, serialized, "utf8");
    try {
      fs.renameSync(tempFile, STATE_FILE);
    } catch {
      fs.writeFileSync(STATE_FILE, serialized, "utf8");
      try {
        fs.unlinkSync(tempFile);
      } catch {
        // ignore
      }
    }
    globalThis.__deinsaLiveStateHadDiskFile = true;
  } catch {
    try {
      if (fs.existsSync(tempFile)) fs.unlinkSync(tempFile);
    } catch {
      // ignore
    }
    // Keep in-memory state if filesystem write fails
  }
}

function getSupabaseRestConfig(): {
  url: string;
  key: string;
  hasSecret: boolean;
} | null {
  const url = (
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    ""
  )
    .trim()
    .replace(/\/+$/, "");
  const secret = (
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ""
  ).trim();
  const pub = (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    ""
  ).trim();
  const key = secret || pub;
  if (!url || !key) return null;
  return { url, key, hasSecret: Boolean(secret) };
}

function supabaseHeaders(key: string): Record<string, string> {
  if (key.startsWith("sb_")) {
    return { apikey: key };
  }
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
  };
}

const STORAGE_BUCKET = "deinsa-live-state";
const STORAGE_OBJECT = "global.json";

async function ensureStorageBucket(cfg: {
  url: string;
  key: string;
}): Promise<boolean> {
  if (globalThis.__deinsaBucketReady) return true;
  try {
    const res = await fetch(`${cfg.url}/storage/v1/bucket`, {
      method: "POST",
      headers: {
        ...supabaseHeaders(cfg.key),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        id: STORAGE_BUCKET,
        name: STORAGE_BUCKET,
        public: false,
      }),
      cache: "no-store",
    });
    if (res.ok || res.status === 409) {
      globalThis.__deinsaBucketReady = true;
      return true;
    }
    const txt = await res.text().catch(() => "");
    if (res.status === 400 && /already exists|duplicate/i.test(txt)) {
      globalThis.__deinsaBucketReady = true;
      return true;
    }
  } catch {
    // ignore
  }
  return false;
}

async function loadFromStorageBucket(cfg: {
  url: string;
  key: string;
}): Promise<{
  status: "found" | "empty" | "error";
  mode: "storage";
  state?: LiveAppState;
  updatedAt: string | null;
}> {
  try {
    const res = await fetch(
      `${cfg.url}/storage/v1/object/${STORAGE_BUCKET}/${STORAGE_OBJECT}`,
      {
        headers: supabaseHeaders(cfg.key),
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      }
    );
    if (!res.ok) {
      if (res.status === 404 || res.status === 400) {
        return { status: "empty", mode: "storage", updatedAt: null };
      }
      globalThis.__deinsaStorageError = `storage_get_${res.status}`;
      return { status: "error", mode: "storage", updatedAt: null };
    }
    const raw = (await res.json()) as Partial<LiveAppState>;
    if (!raw || !Array.isArray(raw.pasantes)) {
      return { status: "empty", mode: "storage", updatedAt: null };
    }
    const normalized = normalizeParsedState(raw);
    ensureSecretLeaderPasante(normalized);
    ensureGlobalSupervisorLeader(normalized);
    ensureDailyAttendanceDefaults(normalized);
    globalThis.__deinsaSupabaseVerified = true;
    globalThis.__deinsaStorageError = undefined;
    globalThis.__deinsaBucketReady = true;
    return {
      status: "found",
      mode: "storage",
      state: normalized,
      updatedAt: res.headers.get("etag") || null,
    };
  } catch (err) {
    globalThis.__deinsaStorageError =
      err instanceof Error ? err.message : "storage_network_error";
    return { status: "error", mode: "storage", updatedAt: null };
  }
}

async function saveToStorageBucket(
  cfg: { url: string; key: string },
  state: LiveAppState
): Promise<"saved" | "skipped"> {
  try {
    await ensureStorageBucket(cfg);
    const res = await fetch(
      `${cfg.url}/storage/v1/object/${STORAGE_BUCKET}/${STORAGE_OBJECT}`,
      {
        method: "POST",
        headers: {
          ...supabaseHeaders(cfg.key),
          "Content-Type": "application/json",
          "x-upsert": "true",
        },
        body: JSON.stringify(state),
        cache: "no-store",
      }
    );
    if (res.ok) {
      globalThis.__deinsaSupabaseVerified = true;
      globalThis.__deinsaStorageError = undefined;
      globalThis.__deinsaBucketReady = true;
      return "saved";
    }
    globalThis.__deinsaSupabaseVerified = false;
    globalThis.__deinsaStorageError = `storage_post_${res.status}`;
    return "skipped";
  } catch (err) {
    globalThis.__deinsaSupabaseVerified = false;
    globalThis.__deinsaStorageError =
      err instanceof Error ? err.message : "storage_write_error";
    return "skipped";
  }
}

type SupabaseLoadResult =
  | {
      status: "found";
      mode: "table" | "storage";
      state: LiveAppState;
      updatedAt: string | null;
    }
  | { status: "empty" }
  | { status: "error" };

const LICITACIONES_ROW_ID = "global_licitaciones";
const POLICIES_ROW_ID = "global_policies";

async function loadAuxiliaryRow(
  cfg: { url: string; key: string },
  rowId: string
): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(
      `${cfg.url}/rest/v1/app_live_state?id=eq.${encodeURIComponent(rowId)}&select=state`,
      {
        headers: supabaseHeaders(cfg.key),
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      }
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{ state?: Record<string, unknown> }>;
    return rows?.[0]?.state || null;
  } catch {
    return null;
  }
}

async function saveAuxiliaryRow(
  cfg: { url: string; key: string },
  rowId: string,
  payload: Record<string, unknown>
): Promise<boolean> {
  try {
    const res = await fetch(`${cfg.url}/rest/v1/app_live_state?on_conflict=id`, {
      method: "POST",
      headers: {
        ...supabaseHeaders(cfg.key),
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: toPostgresSafeJson([
        { id: rowId, state: payload, updated_at: new Date().toISOString() },
      ]),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function isLicitacionAction(action: LiveStateAction): boolean {
  if (
    action.type === "upsert_licitacion" ||
    action.type === "import_licitaciones" ||
    action.type === "approve_licitacion_alert" ||
    action.type === "claim_licitacion_subfase" ||
    action.type === "assign_licitacion_subfase" ||
    action.type === "toggle_licitacion_subfase" ||
    action.type === "add_licitacion_subfase" ||
    action.type === "delete_licitacion"
  ) {
    return true;
  }
  if (
    action.type === "sync_client_snapshot" &&
    Array.isArray(action.snapshot?.licitaciones) &&
    action.snapshot.licitaciones.length > 0
  ) {
    return true;
  }
  return false;
}

function isPolicyAction(action: LiveStateAction): boolean {
  return (
    action.type === "upsert_policy_document" ||
    action.type === "delete_policy_document"
  );
}

function stripHeavyFromCore(state: LiveAppState): LiveAppState {
  return {
    ...state,
    licitaciones: [],
    policyDocuments: [],
    splitStorageMigrated: true,
    licitacionesVersion: state.licitacionesVersion || 1,
    policiesVersion: state.policiesVersion || 1,
  };
}

async function migrateSplitRowsIfNeeded(
  cfg: { url: string; key: string },
  loaded: Extract<SupabaseLoadResult, { status: "found" }>
): Promise<Extract<SupabaseLoadResult, { status: "found" }>> {
  const s = loaded.state;
  const hasInlineHeavy =
    (Array.isArray(s.licitaciones) && s.licitaciones.length > 0) ||
    (Array.isArray(s.policyDocuments) && s.policyDocuments.length > 0);
  if (loaded.mode !== "table" || (s.splitStorageMigrated && !hasInlineHeavy)) {
    return loaded;
  }

  const licVersion = s.licitacionesVersion || 1;
  const polVersion = s.policiesVersion || 1;
  const existingLic = await loadAuxiliaryRow(cfg, LICITACIONES_ROW_ID);
  const existingPol = await loadAuxiliaryRow(cfg, POLICIES_ROW_ID);

  const licToStore =
    Array.isArray(s.licitaciones) && s.licitaciones.length > 0
      ? s.licitaciones
      : Array.isArray(existingLic?.licitaciones)
      ? (existingLic.licitaciones as LicitacionItem[])
      : [];
  const polToStore =
    Array.isArray(s.policyDocuments) && s.policyDocuments.length > 0
      ? s.policyDocuments
      : Array.isArray(existingPol?.policyDocuments)
      ? (existingPol.policyDocuments as PolicyDocumentItem[])
      : structuredClone(INITIAL_POLICY_DOCUMENTS);

  const [licSaved, polSaved] = await Promise.all([
    saveAuxiliaryRow(cfg, LICITACIONES_ROW_ID, {
      licitaciones: licToStore,
      version: licVersion,
    }),
    saveAuxiliaryRow(cfg, POLICIES_ROW_ID, {
      policyDocuments: polToStore,
      version: polVersion,
    }),
  ]);

  if (!licSaved || !polSaved) {
    return loaded;
  }

  const compactState: LiveAppState = {
    ...s,
    licitaciones: [],
    policyDocuments: [],
    splitStorageMigrated: true,
    licitacionesVersion: licVersion,
    policiesVersion: polVersion,
  };
  const saved = await saveStateToSupabase(
    compactState,
    loaded.updatedAt,
    "table",
    false
  );
  if (saved === "saved") {
    const refreshed = await loadStateResultFromSupabase();
    if (refreshed.status === "found") {
      return refreshed;
    }
  }
  return {
    ...loaded,
    state: compactState,
  };
}

async function loadStateResultFromSupabase(): Promise<SupabaseLoadResult> {
  const cfg = getSupabaseRestConfig();
  if (!cfg) return { status: "error" };

  const tableRecentlyMissing =
    Boolean(globalThis.__deinsaTableMissingAt) &&
    Date.now() - (globalThis.__deinsaTableMissingAt || 0) < 60000;

  if (!tableRecentlyMissing) {
    try {
      const res = await fetch(
        `${cfg.url}/rest/v1/app_live_state?id=eq.global&select=state,updated_at`,
        {
          headers: supabaseHeaders(cfg.key),
          cache: "no-store",
          signal: AbortSignal.timeout(15000),
        }
      );
      if (res.ok) {
        globalThis.__deinsaSupabaseVerified = true;
        globalThis.__deinsaStorageError = undefined;
        globalThis.__deinsaTableMissingAt = undefined;
        const rows = (await res.json()) as Array<{
          state?: Partial<LiveAppState>;
          updated_at?: string;
        }>;
        if (!Array.isArray(rows) || rows.length === 0) {
          const storageFallback = await loadFromStorageBucket(cfg);
          if (storageFallback.status === "found" && storageFallback.state) {
            return {
              status: "found",
              mode: "storage",
              state: storageFallback.state,
              updatedAt: storageFallback.updatedAt,
            };
          }
          return storageFallback.status === "error"
            ? { status: "error" }
            : { status: "empty" };
        }
        const raw = rows[0]?.state;
        if (!raw || !Array.isArray(raw.pasantes)) {
          return { status: "empty" };
        }
        const normalized = normalizeParsedState(raw);
        ensureSecretLeaderPasante(normalized);
        ensureGlobalSupervisorLeader(normalized);
        ensureDailyAttendanceDefaults(normalized);
        return {
          status: "found",
          mode: "table",
          state: normalized,
          updatedAt: rows[0]?.updated_at || null,
        };
      }
      if (res.status === 404) {
        globalThis.__deinsaTableMissingAt = Date.now();
        const storageFallback = await loadFromStorageBucket(cfg);
        if (storageFallback.status === "found" && storageFallback.state) {
          return {
            status: "found",
            mode: "storage",
            state: storageFallback.state,
            updatedAt: storageFallback.updatedAt,
          };
        }
        return storageFallback.status === "error"
          ? { status: "error" }
          : { status: "empty" };
      }
      globalThis.__deinsaSupabaseVerified = false;
      globalThis.__deinsaStorageError = `supabase_get_${res.status}`;
      return { status: "error" };
    } catch (err) {
      globalThis.__deinsaStorageError =
        err instanceof Error ? err.message : "supabase_network_error";
      return { status: "error" };
    }
  }

  const storageRes = await loadFromStorageBucket(cfg);
  if (storageRes.status === "found" && storageRes.state) {
    return {
      status: "found",
      mode: "storage",
      state: storageRes.state,
      updatedAt: storageRes.updatedAt,
    };
  }
  return storageRes.status === "empty" ? { status: "empty" } : { status: "error" };
}

function toPostgresSafeJson(payload: unknown): string {
  return JSON.stringify(payload, (_key, value) =>
    typeof value === "string" ? value.replace(/\u0000/g, "") : value
  );
}

async function saveStateToSupabase(
  state: LiveAppState,
  expectedUpdatedAt?: string | null,
  preferredMode?: "table" | "storage",
  allowUnconditionalWrite = false
): Promise<"saved" | "conflict" | "error" | "skipped"> {
  const cfg = getSupabaseRestConfig();
  if (!cfg) return "skipped";

  const tableRecentlyMissing =
    preferredMode === "storage" ||
    (Boolean(globalThis.__deinsaTableMissingAt) &&
      Date.now() - (globalThis.__deinsaTableMissingAt || 0) < 60000);

  if (!tableRecentlyMissing) {
    const nextUpdatedAt = new Date().toISOString();
    try {
      if (expectedUpdatedAt && preferredMode === "table") {
        const patchRes = await fetch(
          `${cfg.url}/rest/v1/app_live_state?id=eq.global&updated_at=eq.${encodeURIComponent(
            expectedUpdatedAt
          )}`,
          {
            method: "PATCH",
            headers: {
              ...supabaseHeaders(cfg.key),
              "Content-Type": "application/json",
              Prefer: "return=representation",
            },
            body: toPostgresSafeJson({ state, updated_at: nextUpdatedAt }),
            cache: "no-store",
            signal: AbortSignal.timeout(15000),
          }
        );
        if (patchRes.ok) {
          const updatedRows = (await patchRes.json()) as unknown[];
          if (Array.isArray(updatedRows) && updatedRows.length > 0) {
            globalThis.__deinsaSupabaseVerified = true;
            globalThis.__deinsaStorageError = undefined;
            return "saved";
          }
          return "conflict";
        }
        if (patchRes.status === 404) {
          globalThis.__deinsaTableMissingAt = Date.now();
        } else {
          globalThis.__deinsaStorageError = `supabase_patch_${patchRes.status}`;
          return "error";
        }
      }

      if (!globalThis.__deinsaTableMissingAt && allowUnconditionalWrite) {
        const postRes = await fetch(
          `${cfg.url}/rest/v1/app_live_state?on_conflict=id`,
          {
            method: "POST",
            headers: {
              ...supabaseHeaders(cfg.key),
              "Content-Type": "application/json",
              Prefer: "resolution=merge-duplicates,return=minimal",
            },
            body: toPostgresSafeJson([{ id: "global", state, updated_at: nextUpdatedAt }]),
            cache: "no-store",
            signal: AbortSignal.timeout(15000),
          }
        );
        if (postRes.ok) {
          globalThis.__deinsaSupabaseVerified = true;
          globalThis.__deinsaStorageError = undefined;
          return "saved";
        }
        if (postRes.status === 404) {
          globalThis.__deinsaTableMissingAt = Date.now();
        } else {
          globalThis.__deinsaStorageError = `supabase_post_${postRes.status}`;
          return "error";
        }
      }
    } catch (err) {
      globalThis.__deinsaStorageError =
        err instanceof Error ? err.message : "supabase_write_error";
      return "error";
    }
  }

  if (preferredMode === "storage" || globalThis.__deinsaTableMissingAt || allowUnconditionalWrite) {
    const storageSave = await saveToStorageBucket(cfg, state);
    return storageSave === "saved" ? "saved" : "error";
  }
  return "error";
}

export async function getLiveStateAsync(opts?: {
  includeHeavy?: boolean;
}): Promise<LiveAppState> {
  const includeHeavy = opts?.includeHeavy !== false;
  const cfg = getSupabaseRestConfig();
  let loaded = await loadStateResultFromSupabase();
  if (loaded.status === "found" && cfg && loaded.mode === "table") {
    loaded = await migrateSplitRowsIfNeeded(cfg, loaded);
  }
  if (loaded.status === "found") {
    const coreState = loaded.state;
    if (!includeHeavy) {
      return {
        ...coreState,
        licitaciones: [],
        policyDocuments: [],
        partialHeavyOmitted: true,
      };
    }

    if (cfg && coreState.splitStorageMigrated) {
      const [auxLic, auxPol] = await Promise.all([
        loadAuxiliaryRow(cfg, LICITACIONES_ROW_ID),
        loadAuxiliaryRow(cfg, POLICIES_ROW_ID),
      ]);
      const hydrated: LiveAppState = {
        ...coreState,
        licitaciones: Array.isArray(auxLic?.licitaciones)
          ? (auxLic.licitaciones as LicitacionItem[]).filter(
              (l) => l && Array.isArray(l.subfases)
            )
          : coreState.licitaciones || [],
        policyDocuments: Array.isArray(auxPol?.policyDocuments)
          ? (auxPol.policyDocuments as PolicyDocumentItem[])
          : coreState.policyDocuments || [],
      };
      globalThis.__deinsaLiveState = hydrated;
      return hydrated;
    }

    globalThis.__deinsaLiveState = coreState;
    return coreState;
  }
  const local = getLiveState();
  if (loaded.status === "empty" && cfg) {
    await saveStateToSupabase(local, null, undefined, true);
  }
  return local;
}

export async function getLicitacionesSliceAsync(): Promise<{
  licitaciones: LicitacionItem[];
  licitacionesVersion: number;
}> {
  const cfg = getSupabaseRestConfig();
  const loaded = await loadStateResultFromSupabase();
  if (loaded.status === "found" && cfg && loaded.state.splitStorageMigrated) {
    const auxLic = await loadAuxiliaryRow(cfg, LICITACIONES_ROW_ID);
    return {
      licitaciones: Array.isArray(auxLic?.licitaciones)
        ? (auxLic.licitaciones as LicitacionItem[]).filter(
            (l) => l && Array.isArray(l.subfases)
          )
        : [],
      licitacionesVersion: loaded.state.licitacionesVersion || 1,
    };
  }
  const full = await getLiveStateAsync({ includeHeavy: true });
  return {
    licitaciones: full.licitaciones || [],
    licitacionesVersion: full.licitacionesVersion || 1,
  };
}

export async function applyLiveActionAsync(
  action: LiveStateAction
): Promise<LiveAppState> {
  return enqueueServerMutation(async () => {
    const cfg = getSupabaseRestConfig();
    if (!cfg) {
      return applyLiveAction(action);
    }

    const needsLic = isLicitacionAction(action);
    const needsPol = isPolicyAction(action);

    for (let attempt = 0; attempt < 20; attempt++) {
      let loadRes = await loadStateResultFromSupabase();
      if (loadRes.status === "error") {
        await new Promise((r) =>
          setTimeout(r, 70 + attempt * 35 + Math.floor(Math.random() * 80))
        );
        continue;
      }

      if (loadRes.status === "found" && loadRes.mode === "table") {
        loadRes = await migrateSplitRowsIfNeeded(cfg, loadRes);
      }

      const baseState =
        loadRes.status === "found" ? loadRes.state : structuredClone(getLiveState());
      const workingCopy = structuredClone(baseState);

      if (baseState.splitStorageMigrated && (needsLic || needsPol)) {
        const [auxLic, auxPol] = await Promise.all([
          needsLic ? loadAuxiliaryRow(cfg, LICITACIONES_ROW_ID) : Promise.resolve(null),
          needsPol ? loadAuxiliaryRow(cfg, POLICIES_ROW_ID) : Promise.resolve(null),
        ]);
        if (needsLic && Array.isArray(auxLic?.licitaciones)) {
          workingCopy.licitaciones = auxLic.licitaciones as LicitacionItem[];
        }
        if (needsPol && Array.isArray(auxPol?.policyDocuments)) {
          workingCopy.policyDocuments = auxPol.policyDocuments as PolicyDocumentItem[];
        }
      }

      const prevVersion = baseState.version || 0;
      const updated = applyLiveActionOnState(workingCopy, action);

      // Si la acción no modificó el estado (por ej. registro ya aceptado o acción sin cambios), evitar escritura innecesaria
      if ((updated.version || 0) === prevVersion) {
        const responseState = updated.splitStorageMigrated
          ? {
              ...stripHeavyFromCore(updated),
              ...(needsLic ? { licitaciones: updated.licitaciones || [] } : {}),
              partialHeavyOmitted: !needsLic,
            }
          : updated;
        globalThis.__deinsaLiveState = updated;
        return responseState;
      }

      let stateToPersist = updated;
      if (
        baseState.splitStorageMigrated ||
        (loadRes.status === "found" && loadRes.mode === "table")
      ) {
        if (needsLic) {
          const nextLicVersion = (baseState.licitacionesVersion || 1) + 1;
          const okLic = await saveAuxiliaryRow(cfg, LICITACIONES_ROW_ID, {
            licitaciones: updated.licitaciones || [],
            version: nextLicVersion,
          });
          if (!okLic) {
            await new Promise((r) => setTimeout(r, 80 + attempt * 25));
            continue;
          }
          updated.licitacionesVersion = nextLicVersion;
        }
        if (needsPol) {
          const nextPolVersion = (baseState.policiesVersion || 1) + 1;
          const okPol = await saveAuxiliaryRow(cfg, POLICIES_ROW_ID, {
            policyDocuments: updated.policyDocuments || [],
            version: nextPolVersion,
          });
          if (!okPol) {
            await new Promise((r) => setTimeout(r, 80 + attempt * 25));
            continue;
          }
          updated.policiesVersion = nextPolVersion;
        }
        if (baseState.splitStorageMigrated) {
          stateToPersist = stripHeavyFromCore(updated);
        }
      }

      const saveResult = await saveStateToSupabase(
        stateToPersist,
        loadRes.status === "found" ? loadRes.updatedAt : null,
        loadRes.status === "found" ? loadRes.mode : undefined,
        loadRes.status === "empty"
      );
      if (saveResult === "saved") {
        globalThis.__deinsaLiveState = updated;
        if (stateToPersist.splitStorageMigrated) {
          return {
            ...stateToPersist,
            ...(needsLic ? { licitaciones: updated.licitaciones || [] } : {}),
            partialHeavyOmitted: !needsLic,
          };
        }
        return updated;
      }
      await new Promise((r) =>
        setTimeout(r, 45 + attempt * 25 + Math.floor(Math.random() * 85))
      );
    }

    throw new Error(
      "Conflicto de concurrencia o conexión temporal al guardar en Supabase. Reintenta."
    );
  });
}

export async function resetLiveStateAsync(): Promise<LiveAppState> {
  return enqueueServerMutation(async () => {
    const updated = resetLiveState();
    await saveStateToSupabase(updated, null, undefined, true);
    return updated;
  });
}

export type LiveStateAction =
  | {
    type: "respond_agenda_meeting";
    eventId: string;
    participantEmail: string;
    response: "accepted" | "declined" | "maybe";
    }
  | { type: "register_pasante"; id?: string; name: string; email: string }
  | {
      type: "ping_presence";
      email: string;
      route?: string;
      sessionId?: string;
    }
  | {
      type: "record_pasante_activity";
      email: string;
      route?: string;
      action: string;
      detail?: string;
      sessionId?: string;
    }
  | {
      type: "end_pasante_session";
      email: string;
      sessionId?: string;
    }
  | {
      type: "sync_pasante_progress";
      email: string;
      modulesCompleted: number;
      overallPercent: number;
      badgesCount: number;
      points: number;
      currentModuleTitle: string;
      moduleRoute: PasanteUser["moduleRoute"];
      onboardingProgress?: PasanteOnboardingProgress;
    }
  | {
      type: "accept_pasante_to_dept";
      pasanteId: string;
      pasanteEmail?: string;
      department: string;
      project: string;
      forceReassign?: boolean;
    }
  | {
      type: "reject_pasante_from_dept";
      pasanteId: string;
      pasanteEmail?: string;
      department: string;
    }
  | {
      type: "assign_pasante";
      pasanteId: string;
      pasanteEmail?: string;
      department: string;
      project: string;
    }
  | {
      type: "update_pasante";
      pasanteId: string;
      patch: Partial<PasanteUser>;
    }
  | { type: "delete_pasante"; pasanteId: string }
  | { type: "toggle_block_pasante"; pasanteId: string }
  | { type: "create_department"; name: string }
  | { type: "delete_department"; name: string }
  | {
      type: "assign_leader_department";
      leaderId: string;
      leaderEmail?: string;
      sector: string;
    }
  | { type: "add_leader"; leader: Omit<LeaderUser, "id">; id?: string }
  | { type: "register_leader"; name: string; email: string }
  | {
      type: "approve_leader";
      leaderId: string;
      leaderEmail?: string;
      sector?: string;
      permissions?: LeaderUser["permissions"];
    }
  | { type: "delete_leader"; leaderId: string }
  | {
      type: "convert_pasante_to_leader";
      pasanteId: string;
      sector?: string;
    }
  | { type: "convert_leader_to_pasante"; leaderId: string }
  | { type: "toggle_leader_status"; leaderId: string }
  | {
      type: "send_chat";
      message: Omit<ChatMessage, "id" | "timestamp" | "read"> & {
        id?: string;
        timestamp?: string;
      };
    }
  | { type: "upsert_module_override"; override: ModuleOverrideData }
  | { type: "upsert_module"; module: EditableModule }
  | { type: "delete_module"; moduleId: string }
  | { type: "upsert_task"; task: PasanteTask }
  | { type: "delete_task"; taskId: string }
  | {
      type: "submit_task";
      taskId: string;
      link: string;
      note: string;
    }
  | {
      type: "add_feedback_reply";
      feedbackId: string;
      text: string;
      isIntern: boolean;
    }
  | { type: "upsert_agenda_event"; event: AgendaEvent }
  | { type: "toggle_agenda_event"; eventId: string }
  | { type: "delete_agenda_event"; eventId: string }
  | { type: "update_attendance_config"; config: AttendanceConfig }
  | {
      type: "regenerate_attendance_code";
      date: string;
      shift: AttendanceShift;
      generatedBy: string;
    }
  | { type: "record_attendance"; record: AttendanceRecord }
  | { type: "submit_absence"; absence: AbsenceReport }
  | {
      type: "update_absence_status";
      absenceId: string;
      status: AbsenceReport["status"];
    }
  | { type: "submit_suggestion"; item: SuggestionMailboxItem }
  | {
      type: "update_suggestion_status";
      suggestionId: string;
      status: SuggestionMailboxItem["status"];
    }
  | { type: "upsert_special_schedule"; grant: SpecialScheduleGrant }
  | { type: "toggle_special_schedule"; grantId: string }
  | { type: "delete_special_schedule"; grantId: string }
  | { type: "upsert_licitacion"; item: LicitacionItem }
  | { type: "import_licitaciones"; items: LicitacionItem[] }
  | {
      type: "approve_licitacion_alert";
      licitacionId: string;
      approvedByName: string;
      approvedByEmail: string;
    }
  | {
      type: "claim_licitacion_subfase";
      licitacionId: string;
      subfaseId: string;
      userEmail: string;
      userName: string;
    }
  | {
      type: "assign_licitacion_subfase";
      licitacionId: string;
      subfaseId: string;
      targetEmail: string;
      targetName: string;
      assignedByName: string;
    }
  | {
      type: "toggle_licitacion_subfase";
      licitacionId: string;
      subfaseId: string;
      userName: string;
    }
  | {
      type: "add_licitacion_subfase";
      licitacionId: string;
      subfase: LicitacionSubfase;
    }
  | { type: "delete_licitacion"; licitacionId: string }
  | {
      type: "update_webmail_sync_status";
      status: Partial<WebmailSyncStatus>;
    }
  | { type: "upsert_policy_document"; doc: PolicyDocumentItem }
  | { type: "delete_policy_document"; docId: string }
  | {
      type: "upsert_zoom_segments";
      segments: ZoomParticipantSegment[];
      replaceSource?: "zoom_api" | "zoom_csv";
    }
  | {
      type: "update_zoom_sync_status";
      status: Partial<ZoomSyncStatus>;
    }
  | {
      type: "set_zoom_person_alias";
      normalizedZoomName: string;
      pasanteEmail: string;
    }
  | {
      type: "add_control_wheel_entry";
      entry: ControlWheelEntry;
      nextCycle?: number;
    }
  | {
      type: "excuse_control_wheel_entry";
      entryId: string;
      reason: string;
      excusedByName: string;
    }
  | { type: "reset_control_wheel_cycle" }
  | { type: "add_control_wheel_note"; note: ControlWheelNote }
  | { type: "delete_control_wheel_note"; noteId: string }
  | { type: "submit_platform_feedback"; item: PlatformFeedbackItem }
  | {
      type: "approve_platform_feedback_alert";
      feedbackId: string;
      approvedByName: string;
    }
  | {
      type: "update_platform_feedback_status";
      feedbackId: string;
      status: PlatformFeedbackStatus;
      reviewedByName: string;
    }
  | { type: "delete_platform_feedback"; feedbackId: string }
  | {
      type: "sync_trello_board";
      projects: TrelloProject[];
      cards: TrelloCard[];
    }
  | {
      type: "confirm_pasante_onboarding_week";
      pasanteId: string;
      confirmed: boolean;
      leaderName?: string;
    }
  | { type: "clean_test_accounts_preserve_fixed" }
  | {
      type: "sync_client_snapshot";
      snapshot: Partial<
        Pick<
          LiveAppState,
          | "attendanceConfig"
          | "attendanceCodes"
          | "attendanceRecords"
          | "absences"
          | "suggestions"
          | "agenda"
          | "specialSchedules"
          | "licitaciones"
          | "policyDocuments"
        >
      >;
    };

function appendPasanteActivity(
  target: PasanteUser,
  opts: {
    route?: string;
    action: string;
    detail?: string;
    now?: number;
  }
) {
  const now = opts.now ?? Date.now();
  const route = opts.route || "/dashboard";
  const list: PasanteActivityLog[] = target.activityHistory || [];
  const latest = list[0];
  if (
    latest &&
    latest.action === opts.action &&
    latest.route === route &&
    latest.detail === opts.detail &&
    now - latest.timestamp < 20000
  ) {
    return;
  }
  list.unshift({
    id: `act-${now}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: now,
    route,
    action: opts.action,
    detail: opts.detail,
  });
  target.activityHistory = list.slice(0, 60);
}

function touchPasanteSession(
  target: PasanteUser,
  opts: {
    route?: string;
    sessionId?: string;
    actionText?: string;
    detail?: string;
    now?: number;
  } = {}
) {
  const now = opts.now ?? Date.now();
  const crDate = getCostaRicaNow(new Date(now)).dateStr;
  const route = opts.route || "/dashboard";
  const sessions: PasanteSessionLog[] = target.sessionHistory || [];

  const active = sessions.find(
    (s) =>
      (opts.sessionId && s.id === opts.sessionId) ||
      (s.isActive && s.date === crDate && now - s.lastActiveAt < 30 * 60 * 1000)
  );

  if (active) {
    active.lastActiveAt = now;
    active.isActive = true;
    active.exitedAt = undefined;
    active.lastRoute = route;
    active.durationMinutes = Math.max(
      1,
      Math.round((now - active.enteredAt) / 60000)
    );
  } else {
    for (const old of sessions) {
      if (old.isActive) {
        old.isActive = false;
        old.exitedAt = old.exitedAt || old.lastActiveAt || now;
        old.durationMinutes = Math.max(
          1,
          Math.round((old.exitedAt - old.enteredAt) / 60000)
        );
      }
    }
    sessions.unshift({
      id: opts.sessionId || `ses-${now}`,
      date: crDate,
      enteredAt: now,
      lastActiveAt: now,
      durationMinutes: 1,
      lastRoute: route,
      isActive: true,
    });
    appendPasanteActivity(target, {
      route,
      action: "Ingresó a la plataforma",
      now,
    });
  }

  target.sessionHistory = sessions.slice(0, 120);
  target.lastConnection = "En línea";
  target.connectedToday = true;
  target.lastSeenAt = now;

  if (opts.actionText) {
    target.lastActivity = opts.actionText;
    appendPasanteActivity(target, {
      route,
      action: opts.actionText,
      detail: opts.detail,
      now,
    });
  }
}

function closePasanteSession(
  target: PasanteUser,
  sessionId?: string,
  now = Date.now()
) {
  const sessions: PasanteSessionLog[] = target.sessionHistory || [];
  const active =
    sessions.find((s) => sessionId && s.id === sessionId) ||
    sessions.find((s) => s.isActive);

  let durationMinutes = 1;
  let lastRoute = "/dashboard";

  if (active) {
    active.isActive = false;
    active.lastActiveAt = now;
    active.exitedAt = now;
    durationMinutes = Math.max(
      1,
      Math.round((now - active.enteredAt) / 60000)
    );
    active.durationMinutes = durationMinutes;
    lastRoute = active.lastRoute || lastRoute;
  }

  target.sessionHistory = sessions.slice(0, 120);
  target.lastConnection = "Desconectado";
  target.lastSeenAt = now;
  target.lastActivity = "Salió de la plataforma";
  appendPasanteActivity(target, {
    route: lastRoute,
    action: "Salió de la plataforma",
    detail: `Tiempo conectado: ${durationMinutes} min`,
    now,
  });
}

function logActivityByEmail(
  state: LiveAppState,
  email: string | undefined,
  action: string,
  detail?: string,
  route?: string
) {
  if (!email) return;
  const target = state.pasantes.find(
    (p) => p.email.toLowerCase() === email.trim().toLowerCase()
  );
  if (!target) return;
  touchPasanteSession(target, {
    route,
    actionText: action,
    detail,
  });
}

export function applyLiveAction(action: LiveStateAction): LiveAppState {
  return applyLiveActionOnState(getLiveState(), action);
}

function findPasanteIndex(
  pasantes: PasanteUser[],
  pasanteId: string,
  pasanteEmail?: string
): number {
  const byId = pasantes.findIndex((p) => p.id === pasanteId);
  if (byId !== -1) return byId;
  if (pasanteEmail) {
    const clean = pasanteEmail.trim().toLowerCase();
    return pasantes.findIndex((p) => p.email.toLowerCase() === clean);
  }
  return -1;
}

function applyLiveActionOnState(
  state: LiveAppState,
  action: LiveStateAction
): LiveAppState {
  switch (action.type) {
    case "respond_agenda_meeting": {
      const event = state.agenda.find((item) => item.id === action.eventId);

      if (!event?.participants) {
        return state;
      }

      const participants = event.participants;
      event.participants = participants.map((participant) =>
        participant.email.toLowerCase() ===
        action.participantEmail.toLowerCase()
          ? {
              ...participant,
              response: action.response,
              respondedAt: Date.now(),
            }
          : participant
      );

      persistState(state);
      return state;
    }
    case "register_pasante": {
      const cleanEmail = action.email.trim().toLowerCase();
      if (!cleanEmail || cleanEmail === "pasante@deinsaglobal.com") {
        return state;
      }
      if (state.leaders.some((l) => l.email.toLowerCase() === cleanEmail)) {
        return state;
      }
      const existing = state.pasantes.find(
        (p) => p.email.toLowerCase() === cleanEmail
      );
      if (existing) {
        const incomingName = action.name.trim();
        if (
          incomingName &&
          (!existing.name ||
            existing.name === cleanEmail.split("@")[0] ||
            existing.name === "Nuevo Pasante" ||
            existing.name === "Pasante")
        ) {
          existing.name = incomingName;
        }
        touchPasanteSession(existing, { actionText: "Inició sesión" });
        persistState(state);
        return state;
      }

      const now = Date.now();
      const newPasante: PasanteUser = {
        id: action.id || makeUniqueId("pas"),
        name: action.name.trim() || cleanEmail.split("@")[0] || "Nuevo Pasante",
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
        lastSeenAt: now,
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

      touchPasanteSession(newPasante, {
        actionText: "Se registró e ingresó a la plataforma",
        now,
      });
      state.pasantes.unshift(newPasante);
      persistState(state);
      return state;
    }

    case "ping_presence": {
      const cleanEmail = action.email.trim().toLowerCase();
      const target = state.pasantes.find(
        (p) => p.email.toLowerCase() === cleanEmail
      );
      if (target) {
        touchPasanteSession(target, {
          route: action.route,
          sessionId: action.sessionId,
        });
        if (
          target.lastActivity === "Recién registrado" ||
          target.lastActivity.includes("días") ||
          target.lastActivity === "Salió de la plataforma"
        ) {
          target.lastActivity = "Activo ahora";
        }
        persistState(state);
      }
      return state;
    }

    case "record_pasante_activity": {
      const cleanEmail = action.email.trim().toLowerCase();
      const target = state.pasantes.find(
        (p) => p.email.toLowerCase() === cleanEmail
      );
      if (target) {
        touchPasanteSession(target, {
          route: action.route,
          sessionId: action.sessionId,
          actionText: action.action,
          detail: action.detail,
        });
        persistState(state);
      }
      return state;
    }

    case "end_pasante_session": {
      const cleanEmail = action.email.trim().toLowerCase();
      const target = state.pasantes.find(
        (p) => p.email.toLowerCase() === cleanEmail
      );
      if (target) {
        closePasanteSession(target, action.sessionId);
        persistState(state);
      }
      return state;
    }

    case "sync_pasante_progress": {
      const cleanEmail = action.email.trim().toLowerCase();
      const target = state.pasantes.find(
        (p) => p.email.toLowerCase() === cleanEmail
      );
      if (target) {
        const mergedProgress = action.onboardingProgress
          ? mergePasanteProgress(target.onboardingProgress, action.onboardingProgress)
          : target.onboardingProgress;
        if (mergedProgress) {
          target.onboardingProgress = mergedProgress;
        }
        const mergedCompletedCount = mergedProgress
          ? mergedProgress.completedModuleIds.length
          : 0;
        if (action.modulesCompleted >= (target.modulesCompleted || 0)) {
          target.modulesCompleted = Math.max(
            action.modulesCompleted,
            mergedCompletedCount
          );
          target.overallPercent = action.overallPercent;
          target.badgesCount = Math.max(action.badgesCount, mergedCompletedCount);
          target.points = Math.max(action.points, target.points || 0);
          target.currentModuleTitle = action.currentModuleTitle;
          target.moduleRoute = action.moduleRoute;
        }
        touchPasanteSession(target, {
          route: "/dashboard/modulos",
          actionText: `Actualizó avance: ${target.currentModuleTitle} (${target.overallPercent}%)`,
          detail: `${target.modulesCompleted}/8 módulos completados`,
        });
        persistState(state);
      }
      return state;
    }

    case "accept_pasante_to_dept": {
      const idx = findPasanteIndex(
        state.pasantes,
        action.pasanteId,
        action.pasanteEmail
      );
      if (idx === -1) return state;

      // Evitar que dos líderes de distintos departamentos se sobreescriban al mismo tiempo
      const curr = state.pasantes[idx];
      const normalizedDept =
        action.department === "Sin asignar"
          ? "Sin asignar"
          : normalizeFixedDepartment(action.department);
      if (
        !action.forceReassign &&
        curr.status === "activo" &&
        curr.department &&
        curr.department !== "Sin asignar" &&
        curr.department !== normalizedDept
      ) {
        return state;
      }

      const isUnassigned = normalizedDept === "Sin asignar";
      const existingRejected = curr.rejectedDepartments || [];

      state.pasantes[idx] = {
        ...curr,
        department: normalizedDept,
        project: isUnassigned ? "Sin asignar" : action.project,
        status: isUnassigned ? "pendiente_departamento" : "activo",
        rejectedDepartments: isUnassigned
          ? existingRejected
          : existingRejected.filter((d) => d !== normalizedDept),
        currentModuleTitle: isUnassigned
          ? "Bloqueado hasta asignación"
          : curr.currentModuleTitle.includes("Bloqueado")
          ? "GitHub"
          : curr.currentModuleTitle,
        moduleRoute: curr.moduleRoute.map((m, i) =>
          isUnassigned
            ? { ...m, status: "Bloqueado" }
            : m.status === "Bloqueado"
            ? { ...m, status: i === 0 ? "En curso" : "Pendiente" }
            : m
        ),
      };

      persistState(state);
      return state;
    }

    case "assign_pasante": {
      const idx = findPasanteIndex(
        state.pasantes,
        action.pasanteId,
        action.pasanteEmail
      );
      if (idx === -1) return state;

      const normalizedDept =
        action.department === "Sin asignar"
          ? "Sin asignar"
          : normalizeFixedDepartment(action.department);
      const isUnassigned = normalizedDept === "Sin asignar";
      const existingRejected = state.pasantes[idx].rejectedDepartments || [];

      state.pasantes[idx] = {
        ...state.pasantes[idx],
        department: normalizedDept,
        project: isUnassigned ? "Sin asignar" : action.project,
        status: isUnassigned ? "pendiente_departamento" : "activo",
        rejectedDepartments: isUnassigned
          ? existingRejected
          : existingRejected.filter((d) => d !== normalizedDept),
        currentModuleTitle: isUnassigned
          ? "Bloqueado hasta asignación"
          : state.pasantes[idx].currentModuleTitle.includes("Bloqueado")
          ? "GitHub"
          : state.pasantes[idx].currentModuleTitle,
        moduleRoute: state.pasantes[idx].moduleRoute.map((m, i) =>
          isUnassigned
            ? { ...m, status: "Bloqueado" }
            : m.status === "Bloqueado"
            ? { ...m, status: i === 0 ? "En curso" : "Pendiente" }
            : m
        ),
      };

      persistState(state);
      return state;
    }

    case "reject_pasante_from_dept": {
      const idx = findPasanteIndex(
        state.pasantes,
        action.pasanteId,
        action.pasanteEmail
      );
      if (idx === -1) return state;
      if (isFixedIngenierosEmail(state.pasantes[idx].email)) return state;

      const rejected = new Set(state.pasantes[idx].rejectedDepartments || []);
      rejected.add(action.department);

      const wasInThisDept = state.pasantes[idx].department === action.department;
      state.pasantes[idx] = {
        ...state.pasantes[idx],
        rejectedDepartments: Array.from(rejected),
        ...(wasInThisDept
          ? {
              department: "Sin asignar",
              project: "Sin asignar",
              status: "pendiente_departamento",
              currentModuleTitle: "Bloqueado hasta asignación",
              moduleRoute: state.pasantes[idx].moduleRoute.map((m) => ({
                ...m,
                status: "Bloqueado",
              })),
            }
          : {}),
      };

      persistState(state);
      return state;
    }

    case "update_pasante": {
      const idx = state.pasantes.findIndex((p) => p.id === action.pasanteId);
      if (idx === -1) return state;
      state.pasantes[idx] = { ...state.pasantes[idx], ...action.patch };
      persistState(state);
      return state;
    }

    case "delete_pasante": {
      state.pasantes = state.pasantes.filter(
        (p) => p.id !== action.pasanteId || isFixedIngenierosEmail(p.email)
      );
      persistState(state);
      return state;
    }

    case "toggle_block_pasante": {
      const idx = state.pasantes.findIndex((p) => p.id === action.pasanteId);
      if (idx === -1 || isFixedIngenierosEmail(state.pasantes[idx].email)) {
        return state;
      }
      state.pasantes[idx].status =
        state.pasantes[idx].status === "bloqueado" ? "activo" : "bloqueado";
      persistState(state);
      return state;
    }

    case "create_department": {
      // Mantener únicamente los 4 departamentos fijos configurados
      state.departments = [...INITIAL_DEPARTMENTS];
      return state;
    }

    case "delete_department": {
      // Los 4 departamentos fijos no se eliminan
      state.departments = [...INITIAL_DEPARTMENTS];
      return state;
    }

    case "assign_leader_department": {
      const idx = state.leaders.findIndex(
        (l) =>
          l.id === action.leaderId ||
          (action.leaderEmail &&
            l.email.toLowerCase() === action.leaderEmail.trim().toLowerCase())
      );
      if (idx !== -1) {
        const nextSector =
          action.sector === "Sin asignar"
            ? "Sin asignar"
            : normalizeFixedDepartment(action.sector);
        state.leaders[idx].sector = nextSector;
        if (nextSector !== "Sin asignar") {
          state.leaders[idx].status = "activo";
          state.leaders[idx].permissions = {
            viewModuleProgress: true,
            viewConnections: true,
            viewDeliveries: true,
            viewRanking: true,
            editModules: true,
            gradeInterns: true,
          };
          if (state.leaders[idx].lastAccess.startsWith("Pendiente")) {
            state.leaders[idx].lastAccess = "Autorizado por Super Admin";
          }
        } else {
          state.leaders[idx].status = "bloqueado";
        }
        persistState(state);
      }
      return state;
    }

    case "add_leader": {
      const created: LeaderUser = {
        ...action.leader,
        id: action.id || makeUniqueId("lead"),
      };
      state.leaders.unshift(created);
      if (
        created.sector &&
        created.sector !== "Sin asignar" &&
        !isAllDepartmentsSector(created.sector) &&
        !state.departments.includes(created.sector)
      ) {
        state.departments.push(created.sector);
      }
      persistState(state);
      return state;
    }

    case "toggle_leader_status": {
      const idx = state.leaders.findIndex((l) => l.id === action.leaderId);
      if (idx !== -1 && !isGlobalSupervisorEmail(state.leaders[idx].email)) {
        state.leaders[idx].status =
          state.leaders[idx].status === "activo" ? "bloqueado" : "activo";
        persistState(state);
      }
      return state;
    }

    case "register_leader": {
      const cleanEmail = action.email.trim().toLowerCase();
      if (!cleanEmail) return state;
      if (!isFixedIngenierosEmail(cleanEmail)) {
        state.pasantes = state.pasantes.filter(
          (p) => p.email.trim().toLowerCase() !== cleanEmail
        );
      }
      const existing = state.leaders.find(
        (l) => l.email.toLowerCase() === cleanEmail
      );
      if (existing) {
        existing.lastAccess = "En línea";
        persistState(state);
        return state;
      }

      const newLeader: LeaderUser = {
        id: makeUniqueId("lead"),
        name: action.name.trim() || cleanEmail.split("@")[0] || "Supervisor",
        email: cleanEmail,
        role: "lider",
        sector: "Sin asignar",
        status: "bloqueado",
        assignedPasanteIds: [],
        permissions: {
          viewModuleProgress: false,
          viewConnections: false,
          viewDeliveries: false,
          viewRanking: false,
          editModules: false,
          gradeInterns: false,
        },
        accessExpiry: "30 jun 2027",
        twoFactorActive: false,
        lastAccess: "Pendiente de permisos y departamento",
      };
      state.leaders.unshift(newLeader);
      persistState(state);
      return state;
    }

    case "approve_leader": {
      const idx = state.leaders.findIndex(
        (l) =>
          l.id === action.leaderId ||
          (action.leaderEmail &&
            l.email.toLowerCase() === action.leaderEmail.trim().toLowerCase())
      );
      if (idx === -1) return state;
      const rawSector = action.sector?.trim() || state.leaders[idx].sector;
      const nextSector =
        !rawSector || rawSector === "Sin asignar"
          ? "Sin asignar"
          : normalizeFixedDepartment(rawSector);
      state.leaders[idx] = {
        ...state.leaders[idx],
        status: "activo",
        sector: nextSector,
        permissions: action.permissions ?? {
          viewModuleProgress: true,
          viewConnections: true,
          viewDeliveries: true,
          viewRanking: true,
          editModules: true,
          gradeInterns: true,
        },
        lastAccess: "Autorizado por Super Admin",
      };
      persistState(state);
      return state;
    }

    case "delete_leader": {
      state.leaders = state.leaders.filter(
        (l) => l.id !== action.leaderId || isGlobalSupervisorEmail(l.email)
      );
      persistState(state);
      return state;
    }

    case "convert_pasante_to_leader": {
      const pIdx = state.pasantes.findIndex((p) => p.id === action.pasanteId);
      if (pIdx === -1) return state;
      if (isFixedIngenierosEmail(state.pasantes[pIdx].email)) return state;
      const pasante = state.pasantes[pIdx];
      const nextSector =
        action.sector ||
        (pasante.department && pasante.department !== "Sin asignar"
          ? pasante.department
          : "Sin asignar");

      state.pasantes = state.pasantes.filter((p) => p.id !== action.pasanteId);

      const existingLead = state.leaders.find(
        (l) => l.email.toLowerCase() === pasante.email.toLowerCase()
      );
      if (existingLead) {
        existingLead.status = "activo";
        existingLead.sector = nextSector;
        existingLead.permissions = {
          viewModuleProgress: true,
          viewConnections: true,
          viewDeliveries: true,
          viewRanking: true,
          editModules: true,
          gradeInterns: true,
        };
      } else {
        state.leaders.unshift({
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
      }
      persistState(state);
      return state;
    }

    case "convert_leader_to_pasante": {
      const lIdx = state.leaders.findIndex((l) => l.id === action.leaderId);
      if (lIdx === -1) return state;
      const leader = state.leaders[lIdx];
      if (isGlobalSupervisorEmail(leader.email)) return state;
      state.leaders = state.leaders.filter((l) => l.id !== action.leaderId);

      const hasSector = leader.sector && leader.sector !== "Sin asignar";
      const existingPas = state.pasantes.find(
        (p) => p.email.toLowerCase() === leader.email.toLowerCase()
      );
      if (!existingPas) {
        state.pasantes.unshift({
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
      }
      persistState(state);
      return state;
    }

    case "send_chat": {
      const msgId = action.message.id || makeUniqueId("msg");
      if (state.chatMessages.some((m) => m.id === msgId)) {
        return state;
      }
      const newMsg: ChatMessage = {
        ...action.message,
        id: msgId,
        timestamp:
          action.message.timestamp ||
          new Date().toLocaleTimeString("es-CO", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        read: false,
      };
      state.chatMessages.push(newMsg);
      if (action.message.senderRole === "pasante") {
        logActivityByEmail(
          state,
          action.message.senderEmail,
          "Envió mensaje en Chat en vivo",
          action.message.message.slice(0, 80),
          "/dashboard/chat"
        );
      }
      persistState(state);
      return state;
    }

    case "upsert_module_override": {
      state.moduleOverrides[action.override.moduleId] = action.override;
      persistState(state);
      return state;
    }

    case "upsert_module": {
      const idx = state.modules.findIndex((m) => m.id === action.module.id);
      if (idx !== -1) {
        state.modules[idx] = action.module;
      } else {
        state.modules.push(action.module);
      }
      persistState(state);
      return state;
    }

    case "delete_module": {
      state.modules = state.modules.filter((m) => m.id !== action.moduleId);
      persistState(state);
      return state;
    }

    case "upsert_task": {
      const idx = state.tasks.findIndex((t) => t.id === action.task.id);
      if (idx !== -1) {
        state.tasks[idx] = action.task;
      } else {
        state.tasks.unshift(action.task);
      }
      persistState(state);
      return state;
    }

    case "delete_task": {
      state.tasks = state.tasks.filter((t) => t.id !== action.taskId);
      persistState(state);
      return state;
    }

    case "submit_task": {
      const idx = state.tasks.findIndex((t) => t.id === action.taskId);
      if (idx !== -1) {
        state.tasks[idx].submissionLink = action.link;
        state.tasks[idx].noteForSupervisor = action.note;
        state.tasks[idx].status = "entregado";
        const owner = state.pasantes.find(
          (p) => p.id === state.tasks[idx].pasanteId
        );
        if (owner) {
          logActivityByEmail(
            state,
            owner.email,
            `Entregó proyecto: ${state.tasks[idx].title}`,
            action.link,
            "/dashboard/proyectos"
          );
        }
        persistState(state);
      }
      return state;
    }

    case "add_feedback_reply": {
      const idx = state.feedbacks.findIndex((f) => f.id === action.feedbackId);
      if (idx !== -1) {
        state.feedbacks[idx].messages.push({
          author: action.isIntern ? "Pasante" : "Supervisor R&D",
          role: action.isIntern ? "pasante" : "supervisor",
          text: action.text,
          time: "Ahora",
          isIntern: action.isIntern,
        });
        persistState(state);
      }
      return state;
    }

    case "upsert_agenda_event": {
      const idx = state.agenda.findIndex((ev) => ev.id === action.event.id);
      if (idx !== -1) {
        state.agenda[idx] = action.event;
      } else {
        state.agenda.push(action.event);
        if (action.event.authorRole === "pasante") {
          logActivityByEmail(
            state,
            action.event.authorEmail,
            `Agregó en Agenda: ${action.event.title}`,
            `${action.event.date} · ${action.event.time}`,
            "/dashboard/agenda"
          );
        }
      }
      persistState(state);
      return state;
    }

    case "toggle_agenda_event": {
      const idx = state.agenda.findIndex((ev) => ev.id === action.eventId);
      if (idx !== -1) {
        state.agenda[idx].completed = !state.agenda[idx].completed;
        persistState(state);
      }
      return state;
    }

    case "delete_agenda_event": {
      state.agenda = state.agenda.filter((ev) => ev.id !== action.eventId);
      persistState(state);
      return state;
    }

    case "update_attendance_config": {
      state.attendanceConfig = {
        ...action.config,
        updatedAt: Date.now(),
      };
      persistState(state);
      return state;
    }

    case "regenerate_attendance_code": {
      const codes = state.attendanceCodes || [];
      const nextCode: AttendanceDailyCode = {
        date: action.date,
        shift: action.shift,
        code: randomSixDigitCode(),
        generatedAt: Date.now(),
        generatedBy: action.generatedBy,
      };
      const idx = codes.findIndex(
        (c) => c.date === action.date && c.shift === action.shift
      );
      if (idx !== -1) {
        codes[idx] = nextCode;
      } else {
        codes.push(nextCode);
      }
      state.attendanceCodes = codes;
      persistState(state);
      return state;
    }

    case "record_attendance": {
      const records = state.attendanceRecords || [];
      const idx = records.findIndex(
        (r) =>
          r.date === action.record.date &&
          r.shift === action.record.shift &&
          r.userEmail.toLowerCase() === action.record.userEmail.toLowerCase()
      );
      if (idx !== -1) {
        records[idx] = action.record;
      } else {
        records.unshift(action.record);
      }
      state.attendanceRecords = records;
      logActivityByEmail(
        state,
        action.record.userEmail,
        `Registró asistencia (${
          action.record.shift === "morning" ? "Mañana" : "Tarde"
        })`,
        action.record.status === "a_tiempo"
          ? "A tiempo"
          : action.record.status === "horario_especial"
          ? "Horario especial"
          : `Tardía (+${action.record.delayMinutes} min)`,
        "/dashboard/asistencia"
      );
      persistState(state);
      return state;
    }

    case "submit_absence": {
      const absences = state.absences || [];
      absences.unshift(action.absence);
      state.absences = absences;
      logActivityByEmail(
        state,
        action.absence.userEmail,
        `Reportó ausencia (${action.absence.category})`,
        action.absence.cause.slice(0, 80),
        "/dashboard/ausencias"
      );
      persistState(state);
      return state;
    }

    case "update_absence_status": {
      state.absences = (state.absences || []).map((a) =>
        a.id === action.absenceId ? { ...a, status: action.status } : a
      );
      persistState(state);
      return state;
    }

    case "submit_suggestion": {
      const suggestions = state.suggestions || [];
      suggestions.unshift(action.item);
      state.suggestions = suggestions;
      if (!action.item.isAnonymous && action.item.authorEmail) {
        logActivityByEmail(
          state,
          action.item.authorEmail,
          `Envió al buzón (${action.item.type})`,
          action.item.subject,
          "/dashboard/ausencias"
        );
      }
      persistState(state);
      return state;
    }

    case "update_suggestion_status": {
      state.suggestions = (state.suggestions || []).map((s) =>
        s.id === action.suggestionId ? { ...s, status: action.status } : s
      );
      persistState(state);
      return state;
    }

    case "upsert_special_schedule": {
      const list = state.specialSchedules || [];
      const idx = list.findIndex((g) => g.id === action.grant.id);
      if (idx !== -1) {
        list[idx] = action.grant;
      } else {
        list.unshift(action.grant);
      }
      state.specialSchedules = list;
      if (action.grant.targetEmail && action.grant.targetEmail !== "all") {
        logActivityByEmail(
          state,
          action.grant.targetEmail,
          action.grant.kind === "permiso"
            ? `Permiso asignado por ${action.grant.assignedByName}`
            : `Horario especial asignado por ${action.grant.assignedByName}`,
          `${action.grant.startDate} al ${action.grant.endDate}: ${action.grant.justification}`,
          "/dashboard/asistencia"
        );
      }
      persistState(state);
      return state;
    }

    case "toggle_special_schedule": {
      state.specialSchedules = (state.specialSchedules || []).map((g) =>
        g.id === action.grantId ? { ...g, active: !g.active } : g
      );
      persistState(state);
      return state;
    }

    case "delete_special_schedule": {
      state.specialSchedules = (state.specialSchedules || []).filter(
        (g) => g.id !== action.grantId
      );
      persistState(state);
      return state;
    }

    case "upsert_licitacion": {
      const list = state.licitaciones || [];
      const idx = list.findIndex((l) => l.id === action.item.id);
      if (idx !== -1) {
        list[idx] = { ...action.item, updatedAt: Date.now() };
      } else {
        list.unshift(action.item);
      }
      state.licitaciones = list;
      persistState(state);
      return state;
    }

    case "import_licitaciones": {
      const list = state.licitaciones || [];
      let changed = false;
      for (const incoming of action.items || []) {
        const duplicate = list.some(
          (existing) =>
            existing.id === incoming.id ||
            (incoming.emailUid && existing.emailUid === incoming.emailUid) ||
            (incoming.code &&
              existing.code.toLowerCase() === incoming.code.toLowerCase() &&
              existing.sourceFolder === incoming.sourceFolder)
        );
        if (!duplicate) {
          list.unshift(incoming);
          changed = true;
        }
      }
      if (changed) {
        state.licitaciones = list;
        persistState(state);
      }
      return state;
    }

    case "approve_licitacion_alert": {
      const now = Date.now();
      state.licitaciones = (state.licitaciones || []).map((item) =>
        item.id === action.licitacionId
          ? {
              ...item,
              alertPendingApproval: false,
              alertApprovedByName: action.approvedByName,
              alertApprovedByEmail: action.approvedByEmail,
              alertApprovedAt: now,
              updatedAt: now,
            }
          : item
      );
      persistState(state);
      return state;
    }

    case "claim_licitacion_subfase": {
      const now = Date.now();
      const list = state.licitaciones || [];
      const idx = list.findIndex((l) => l.id === action.licitacionId);
      if (idx === -1) return state;
      const parent = list[idx];
      let claimedCode = "";
      let claimedTitle = "";

      const nextSubfases = (parent.subfases || []).map((sf) => {
        if (sf.id !== action.subfaseId) return sf;
        if (
          sf.assignedToEmail &&
          sf.assignedToEmail.toLowerCase() !== action.userEmail.toLowerCase()
        ) {
          return sf;
        }
        claimedCode = sf.code;
        claimedTitle = sf.title;
        return {
          ...sf,
          assignedToEmail: action.userEmail,
          assignedToName: action.userName,
          assignedByName: action.userName,
          assignedAt: sf.assignedAt || now,
        };
      });

      const nextStatus: LicitacionStatus =
        nextSubfases.length > 0 && nextSubfases.every((s) => s.done)
          ? "cerrada"
          : nextSubfases.some((s) => Boolean(s.assignedToEmail) || s.done)
          ? "en_gestion"
          : "sin_asignar";

      list[idx] = {
        ...parent,
        status: nextStatus,
        subfases: nextSubfases,
        updatedAt: now,
      };
      state.licitaciones = list;
      if (claimedCode) {
        logActivityByEmail(
          state,
          action.userEmail,
          `Tomó licitación ${claimedCode}`,
          claimedTitle.slice(0, 80),
          "/dashboard/licitaciones"
        );
      }
      persistState(state);
      return state;
    }

    case "assign_licitacion_subfase": {
      const now = Date.now();
      const list = state.licitaciones || [];
      const idx = list.findIndex((l) => l.id === action.licitacionId);
      if (idx === -1) return state;
      const parent = list[idx];
      const isClearing = !action.targetEmail;
      let assignedCode = "";

      const nextSubfases = (parent.subfases || []).map((sf) => {
        if (sf.id !== action.subfaseId) return sf;
        assignedCode = sf.code;
        return {
          ...sf,
          assignedToEmail: isClearing ? undefined : action.targetEmail,
          assignedToName: isClearing ? undefined : action.targetName,
          assignedByName: isClearing ? undefined : action.assignedByName,
          assignedAt: isClearing ? undefined : now,
        };
      });

      const nextStatus: LicitacionStatus =
        nextSubfases.length > 0 && nextSubfases.every((s) => s.done)
          ? "cerrada"
          : nextSubfases.some((s) => Boolean(s.assignedToEmail) || s.done)
          ? "en_gestion"
          : "sin_asignar";

      list[idx] = {
        ...parent,
        status: nextStatus,
        subfases: nextSubfases,
        updatedAt: now,
      };
      state.licitaciones = list;
      if (!isClearing && assignedCode) {
        logActivityByEmail(
          state,
          action.targetEmail,
          `Licitación ${assignedCode} asignada`,
          `Asignada por ${action.assignedByName}`,
          "/dashboard/licitaciones"
        );
      }
      persistState(state);
      return state;
    }

    case "toggle_licitacion_subfase": {
      const now = Date.now();
      state.licitaciones = (state.licitaciones || []).map((item) => {
        if (item.id !== action.licitacionId) return item;
        const nextSubfases = (item.subfases || []).map((sf) => {
          if (sf.id !== action.subfaseId) return sf;
          const nextDone = !sf.done;
          return {
            ...sf,
            done: nextDone,
            completedAt: nextDone ? now : undefined,
            completedBy: nextDone ? action.userName : undefined,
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
      persistState(state);
      return state;
    }

    case "add_licitacion_subfase": {
      const now = Date.now();
      state.licitaciones = (state.licitaciones || []).map((item) => {
        if (item.id !== action.licitacionId) return item;
        const nextSubfases = [...(item.subfases || []), action.subfase];
        return {
          ...item,
          status:
            item.status === "cerrada" ? "en_gestion" : item.status,
          subfases: nextSubfases,
          updatedAt: now,
        };
      });
      persistState(state);
      return state;
    }

    case "delete_licitacion": {
      state.licitaciones = (state.licitaciones || []).filter(
        (l) => l.id !== action.licitacionId
      );
      persistState(state);
      return state;
    }

    case "update_webmail_sync_status": {
      state.webmailSyncStatus = {
        ...structuredClone(INITIAL_WEBMAIL_SYNC_STATUS),
        ...(state.webmailSyncStatus || {}),
        ...action.status,
      };
      persistState(state);
      return state;
    }

    case "upsert_policy_document": {
      const list = state.policyDocuments || structuredClone(INITIAL_POLICY_DOCUMENTS);
      const idx = list.findIndex((d) => d.id === action.doc.id);
      if (idx !== -1) {
        list[idx] = { ...action.doc, updatedAt: Date.now() };
      } else {
        list.push({ ...action.doc, updatedAt: Date.now() });
      }
      state.policyDocuments = list;
      persistState(state);
      return state;
    }

    case "delete_policy_document": {
      state.policyDocuments = (state.policyDocuments || []).filter(
        (d) =>
          d.id !== action.docId ||
          d.id === "pol-privacidad" ||
          d.id === "pol-incidentes"
      );
      persistState(state);
      return state;
    }

    case "upsert_zoom_segments": {
      const existing = state.zoomSegments || [];
      const base = action.replaceSource
        ? existing.filter((s) => s.source !== action.replaceSource)
        : [...existing];
      const byId = new Map<string, ZoomParticipantSegment>();
      for (const seg of base) byId.set(seg.id, seg);
      for (const seg of action.segments || []) byId.set(seg.id, seg);
      state.zoomSegments = Array.from(byId.values())
        .sort((a, b) => b.joinTimeMs - a.joinTimeMs)
        .slice(0, 3000);
      persistState(state);
      return state;
    }

    case "update_zoom_sync_status": {
      state.zoomSyncStatus = {
        ...structuredClone(INITIAL_ZOOM_SYNC_STATUS),
        ...(state.zoomSyncStatus || {}),
        ...action.status,
      };
      persistState(state);
      return state;
    }

    case "set_zoom_person_alias": {
      const next = { ...(state.zoomPersonAliases || {}) };
      if (!action.pasanteEmail) {
        delete next[action.normalizedZoomName];
      } else {
        next[action.normalizedZoomName] = action.pasanteEmail;
      }
      state.zoomPersonAliases = next;
      persistState(state);
      return state;
    }

    case "add_control_wheel_entry": {
      const list = state.controlWheelHistory || [];
      for (const prev of list) {
        if (
          prev.date === action.entry.date &&
          prev.shift === action.entry.shift &&
          prev.excused &&
          !prev.replacedByName
        ) {
          prev.replacedByName = action.entry.personName;
        }
      }
      if (!list.some((x) => x.id === action.entry.id)) {
        list.unshift(action.entry);
      }
      state.controlWheelHistory = list.slice(0, 500);
      if (typeof action.nextCycle === "number" && action.nextCycle >= 1) {
        state.controlWheelCycle = action.nextCycle;
      }
      persistState(state);
      return state;
    }

    case "excuse_control_wheel_entry": {
      const list = state.controlWheelHistory || [];
      for (const item of list) {
        if (item.id === action.entryId) {
          item.excused = true;
          item.excuseReason = action.reason;
          item.excusedAt = Date.now();
          item.excusedByName = action.excusedByName;
        }
      }
      state.controlWheelHistory = list;
      persistState(state);
      return state;
    }

    case "reset_control_wheel_cycle": {
      state.controlWheelCycle = (state.controlWheelCycle || 1) + 1;
      persistState(state);
      return state;
    }

    case "add_control_wheel_note": {
      const notes = state.controlWheelNotes || [];
      if (!notes.some((n) => n.id === action.note.id)) {
        notes.unshift(action.note);
      }
      state.controlWheelNotes = notes.slice(0, 100);
      persistState(state);
      return state;
    }

    case "delete_control_wheel_note": {
      state.controlWheelNotes = (state.controlWheelNotes || []).filter(
        (n) => n.id !== action.noteId
      );
      persistState(state);
      return state;
    }

    case "submit_platform_feedback": {
      const list = state.platformFeedbacks || [];
      if (!list.some((f) => f.id === action.item.id)) {
        list.unshift(action.item);
      }
      state.platformFeedbacks = list.slice(0, 300);
      persistState(state);
      return state;
    }

    case "approve_platform_feedback_alert": {
      state.platformFeedbacks = (state.platformFeedbacks || []).map((f) =>
        f.id === action.feedbackId
          ? {
              ...f,
              alertPendingApproval: false,
              alertApprovedByName: action.approvedByName,
              alertApprovedAt: Date.now(),
            }
          : f
      );
      persistState(state);
      return state;
    }

    case "update_platform_feedback_status": {
      state.platformFeedbacks = (state.platformFeedbacks || []).map((f) =>
        f.id === action.feedbackId
          ? {
              ...f,
              status: action.status,
              alertPendingApproval: false,
              reviewedByName: action.reviewedByName,
              reviewedAt: Date.now(),
            }
          : f
      );
      persistState(state);
      return state;
    }

    case "sync_trello_board": {
      state.trelloProjects = Array.isArray(action.projects)
        ? action.projects
        : state.trelloProjects || structuredClone(INITIAL_TRELLO_PROJECTS);
      state.trelloCards = Array.isArray(action.cards)
        ? action.cards
        : state.trelloCards || [];
      persistState(state);
      return state;
    }

    case "confirm_pasante_onboarding_week": {
      const idx = state.pasantes.findIndex((p) => p.id === action.pasanteId);
      if (idx === -1) return state;
      const curr = state.pasantes[idx];
      state.pasantes[idx] = {
        ...curr,
        onboardingWeekConfirmed: action.confirmed,
        onboardingWeekConfirmedBy: action.confirmed
          ? action.leaderName || "Líder de Departamento"
          : undefined,
        onboardingWeekConfirmedAt: action.confirmed ? Date.now() : undefined,
      };
      appendPasanteActivity(state.pasantes[idx], {
        route: "/lider",
        action: action.confirmed
          ? `Semana de inducción y Delphos confirmada por ${action.leaderName || "Líder"}`
          : `Confirmación de semana Delphos revertida por ${action.leaderName || "Líder"}`,
      });
      persistState(state);
      return state;
    }

    case "clean_test_accounts_preserve_fixed": {
      const fixedIng =
        state.pasantes.find((p) => isFixedIngenierosEmail(p.email)) ||
        createSecretLeaderPasante();
      fixedIng.department = "Research and Developer";
      fixedIng.status = "activo";
      fixedIng.onboardingWeekConfirmed = false;
      fixedIng.onboardingWeekConfirmedBy = undefined;
      fixedIng.onboardingWeekConfirmedAt = undefined;
      fixedIng.sessionHistory = [];
      fixedIng.activityHistory = [];

      const fixedSup =
        state.leaders.find((l) => isGlobalSupervisorEmail(l.email)) ||
        structuredClone(INITIAL_LEADERS[0]);

      state.departments = [...INITIAL_DEPARTMENTS];
      state.pasantes = [fixedIng];
      state.leaders = [fixedSup];
      state.superAdmins = structuredClone(INITIAL_SUPER_ADMINS);
      state.chatMessages = [];
      state.tasks = [];
      state.feedbacks = [];
      state.agenda = [];
      state.attendanceCodes = [];
      state.attendanceRecords = [];
      state.absences = [];
      state.suggestions = [];
      state.specialSchedules = [];
      state.controlWheelHistory = [];
      state.controlWheelCycle = 1;
      state.controlWheelNotes = [];
      state.platformFeedbacks = [];
      state.zoomSegments = [];
      // PRESERVED intentionally: licitaciones, webmailSyncStatus, policyDocuments, attendanceConfig, modules, moduleOverrides, zoomSyncStatus, zoomPersonAliases
      persistState(state);
      return state;
    }

    case "delete_platform_feedback": {
      state.platformFeedbacks = (state.platformFeedbacks || []).filter(
        (f) => f.id !== action.feedbackId
      );
      persistState(state);
      return state;
    }

    case "sync_client_snapshot": {
      const snap = action.snapshot || {};
      let dirty = false;

      if (
        snap.attendanceConfig &&
        (snap.attendanceConfig.updatedAt || 0) >
          (state.attendanceConfig?.updatedAt || 0)
      ) {
        state.attendanceConfig = snap.attendanceConfig;
        dirty = true;
      }

      if (Array.isArray(snap.attendanceCodes)) {
        const codes = state.attendanceCodes || [];
        for (const c of snap.attendanceCodes) {
          const idx = codes.findIndex(
            (x) => x.date === c.date && x.shift === c.shift
          );
          if (idx === -1) {
            codes.push(c);
            dirty = true;
          } else if ((c.generatedAt || 0) > (codes[idx].generatedAt || 0)) {
            codes[idx] = c;
            dirty = true;
          }
        }
        state.attendanceCodes = codes;
      }

      if (Array.isArray(snap.attendanceRecords)) {
        const recs = state.attendanceRecords || [];
        for (const r of snap.attendanceRecords) {
          if (!recs.some((x) => x.id === r.id)) {
            recs.unshift(r);
            dirty = true;
          }
        }
        state.attendanceRecords = recs;
      }

      if (Array.isArray(snap.absences)) {
        const absences = state.absences || [];
        for (const a of snap.absences) {
          if (!absences.some((x) => x.id === a.id)) {
            absences.unshift(a);
            dirty = true;
          }
        }
        state.absences = absences;
      }

      if (Array.isArray(snap.suggestions)) {
        const suggestions = state.suggestions || [];
        for (const s of snap.suggestions) {
          if (!suggestions.some((x) => x.id === s.id)) {
            suggestions.unshift(s);
            dirty = true;
          }
        }
        state.suggestions = suggestions;
      }

      if (Array.isArray(snap.agenda)) {
        const agenda = state.agenda || [];
        for (const ev of snap.agenda) {
          if (!agenda.some((x) => x.id === ev.id)) {
            agenda.push(ev);
            dirty = true;
          }
        }
        state.agenda = agenda;
      }

      if (Array.isArray(snap.specialSchedules)) {
        const grants = state.specialSchedules || [];
        for (const g of snap.specialSchedules) {
          if (!grants.some((x) => x.id === g.id)) {
            grants.unshift(g);
            dirty = true;
          }
        }
        state.specialSchedules = grants;
      }

      if (Array.isArray(snap.licitaciones)) {
        const licitaciones = state.licitaciones || [];
        for (const lic of snap.licitaciones) {
          if (!licitaciones.some((x) => x.id === lic.id)) {
            licitaciones.unshift(lic);
            dirty = true;
          }
        }
        state.licitaciones = licitaciones;
      }

      if (dirty) {
        persistState(state);
      }
      return state;
    }

    default:
      return state;
  }
}
