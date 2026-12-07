import fs from "fs";
import path from "path";
import {
  AbsenceReport,
  AgendaEvent,
  AttendanceConfig,
  AttendanceDailyCode,
  AttendanceRecord,
  AttendanceShift,
  ChatMessage,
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
  INITIAL_MODULES,
  INITIAL_PASANTES,
  INITIAL_SUGGESTIONS,
  INITIAL_SUPER_ADMINS,
  INITIAL_TASKS,
  ALL_DEPARTMENTS_SECTOR,
  isAllDepartmentsSector,
  isFixedIngenierosEmail,
  isGlobalSupervisorEmail,
  LeaderUser,
  LiveAppState,
  ModuleOverrideData,
  PasanteTask,
  PasanteUser,
  SuggestionMailboxItem,
} from "@/src/services/adminTypes";
import { getCostaRicaNow } from "@/src/lib/time/costaRicaTime";

const STATE_FILE = path.join(process.cwd(), ".deinsa-live-state.json");

declare global {
  var __deinsaLiveState: LiveAppState | undefined;
}

function createSecretLeaderPasante(): PasanteUser {
  return {
    id: "pas-ingenieros2026",
    name: "Equipo Ingenieros R&D Deinsa",
    email: "ingenieros2026@gmail.com",
    role: "pasante",
    status: "activo",
    department: "Ingeniería - R&D",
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
  if (!existing.department || existing.department === "Sin asignar") {
    existing.department = "Ingeniería - R&D";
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

function randomSixDigitCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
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

  const todayCR = getCostaRicaNow().dateStr;
  for (const shift of ["morning", "afternoon"] as AttendanceShift[]) {
    const exists = state.attendanceCodes.some(
      (c) => c.date === todayCR && c.shift === shift
    );
    if (!exists) {
      state.attendanceCodes.push({
        date: todayCR,
        shift,
        code: randomSixDigitCode(),
        generatedAt: Date.now(),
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
  };
  ensureSecretLeaderPasante(initial);
  ensureGlobalSupervisorLeader(initial);
  ensureDailyAttendanceDefaults(initial);
  return initial;
}

export function getLiveState(): LiveAppState {
  if (globalThis.__deinsaLiveState) {
    if (!fs.existsSync(STATE_FILE)) {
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
        globalThis.__deinsaLiveState = {
          ...createInitialState(),
          ...parsed,
          departments:
            Array.isArray(parsed.departments) && parsed.departments.length > 0
              ? parsed.departments
              : [...INITIAL_DEPARTMENTS],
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
          suggestions: Array.isArray(parsed.suggestions)
            ? parsed.suggestions
            : [],
        };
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

export function resetLiveState(): LiveAppState {
  globalThis.__deinsaLiveState = createInitialState();
  persistState(globalThis.__deinsaLiveState);
  return globalThis.__deinsaLiveState;
}

function persistState(state: LiveAppState): void {
  state.version = (state.version || 0) + 1;
  state.updatedAt = Date.now();
  globalThis.__deinsaLiveState = state;
  try {
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), "utf8");
  } catch {
    // Keep in-memory state if filesystem write fails
  }
}

export type LiveStateAction =
  | { type: "register_pasante"; name: string; email: string }
  | { type: "ping_presence"; email: string }
  | {
      type: "sync_pasante_progress";
      email: string;
      modulesCompleted: number;
      overallPercent: number;
      badgesCount: number;
      points: number;
      currentModuleTitle: string;
      moduleRoute: PasanteUser["moduleRoute"];
    }
  | {
      type: "accept_pasante_to_dept";
      pasanteId: string;
      department: string;
      project: string;
    }
  | {
      type: "reject_pasante_from_dept";
      pasanteId: string;
      department: string;
    }
  | {
      type: "assign_pasante";
      pasanteId: string;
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
  | { type: "assign_leader_department"; leaderId: string; sector: string }
  | { type: "add_leader"; leader: Omit<LeaderUser, "id"> }
  | { type: "register_leader"; name: string; email: string }
  | {
      type: "approve_leader";
      leaderId: string;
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
      message: Omit<ChatMessage, "id" | "timestamp" | "read">;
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
    };

export function applyLiveAction(action: LiveStateAction): LiveAppState {
  const state = getLiveState();

  switch (action.type) {
    case "register_pasante": {
      const cleanEmail = action.email.trim().toLowerCase();
      if (!cleanEmail || cleanEmail === "pasante@deinsaglobal.com") {
        return state;
      }
      const existing = state.pasantes.find(
        (p) => p.email.toLowerCase() === cleanEmail
      );
      if (existing) {
        existing.lastConnection = "En línea";
        existing.connectedToday = true;
        existing.lastSeenAt = Date.now();
        persistState(state);
        return state;
      }

      const newPasante: PasanteUser = {
        id: `pas-${Date.now()}`,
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
        target.lastConnection = "En línea";
        target.connectedToday = true;
        target.lastSeenAt = Date.now();
        if (
          target.lastActivity === "Recién registrado" ||
          target.lastActivity.includes("días")
        ) {
          target.lastActivity = "Activo ahora";
        }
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
        target.modulesCompleted = action.modulesCompleted;
        target.overallPercent = action.overallPercent;
        target.badgesCount = action.badgesCount;
        target.points = action.points;
        target.currentModuleTitle = action.currentModuleTitle;
        target.moduleRoute = action.moduleRoute;
        target.lastActivity = "Avance actualizado";
        target.lastConnection = "En línea";
        target.connectedToday = true;
        target.lastSeenAt = Date.now();
        persistState(state);
      }
      return state;
    }

    case "accept_pasante_to_dept":
    case "assign_pasante": {
      const idx = state.pasantes.findIndex((p) => p.id === action.pasanteId);
      if (idx === -1) return state;

      if (
        action.department !== "Sin asignar" &&
        !state.departments.includes(action.department)
      ) {
        state.departments.push(action.department);
      }

      const isUnassigned = action.department === "Sin asignar";
      const existingRejected = state.pasantes[idx].rejectedDepartments || [];

      state.pasantes[idx] = {
        ...state.pasantes[idx],
        department: action.department,
        project: isUnassigned ? "Sin asignar" : action.project,
        status: isUnassigned ? "pendiente_departamento" : "activo",
        rejectedDepartments: isUnassigned
          ? existingRejected
          : existingRejected.filter((d) => d !== action.department),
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
      const idx = state.pasantes.findIndex((p) => p.id === action.pasanteId);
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
      const clean = action.name.trim();
      if (
        clean &&
        !isAllDepartmentsSector(clean) &&
        !state.departments.includes(clean)
      ) {
        state.departments.push(clean);
        persistState(state);
      }
      return state;
    }

    case "delete_department": {
      state.departments = state.departments.filter((d) => d !== action.name);
      state.pasantes = state.pasantes.map((p) =>
        p.department === action.name && !isFixedIngenierosEmail(p.email)
          ? {
              ...p,
              department: "Sin asignar",
              status: "pendiente_departamento",
              currentModuleTitle: "Bloqueado hasta asignación",
            }
          : p
      );
      persistState(state);
      return state;
    }

    case "assign_leader_department": {
      const idx = state.leaders.findIndex((l) => l.id === action.leaderId);
      if (idx !== -1) {
        state.leaders[idx].sector = action.sector;
        if (
          action.sector !== "Sin asignar" &&
          !isAllDepartmentsSector(action.sector) &&
          !state.departments.includes(action.sector)
        ) {
          state.departments.push(action.sector);
        }
        persistState(state);
      }
      return state;
    }

    case "add_leader": {
      const created: LeaderUser = {
        ...action.leader,
        id: `lead-${Date.now()}`,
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
      const existing = state.leaders.find(
        (l) => l.email.toLowerCase() === cleanEmail
      );
      if (existing) {
        existing.lastAccess = "En línea";
        persistState(state);
        return state;
      }

      const newLeader: LeaderUser = {
        id: `lead-${Date.now()}`,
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
      const idx = state.leaders.findIndex((l) => l.id === action.leaderId);
      if (idx === -1) return state;
      const nextSector = action.sector?.trim() || state.leaders[idx].sector;
      state.leaders[idx] = {
        ...state.leaders[idx],
        status: "activo",
        sector: nextSector && nextSector !== "Sin asignar" ? nextSector : "Sin asignar",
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
      if (
        nextSector &&
        nextSector !== "Sin asignar" &&
        !isAllDepartmentsSector(nextSector) &&
        !state.departments.includes(nextSector)
      ) {
        state.departments.push(nextSector);
      }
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
      const newMsg: ChatMessage = {
        ...action.message,
        id: `msg-${Date.now()}`,
        timestamp: new Date().toLocaleTimeString("es-CO", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        read: false,
      };
      state.chatMessages.push(newMsg);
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
      persistState(state);
      return state;
    }

    case "submit_absence": {
      const absences = state.absences || [];
      absences.unshift(action.absence);
      state.absences = absences;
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

    default:
      return state;
  }
}
