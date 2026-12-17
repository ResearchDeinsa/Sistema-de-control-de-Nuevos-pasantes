import type { OnboardingModule } from "./onboardingModules";

export type UserRole = "pasante" | "lider" | "superadmin";
export type UserStatus = "activo" | "bloqueado" | "pendiente_departamento";
export type SectorArea = string;

export interface PasanteSessionLog {
  id: string;
  date: string; // YYYY-MM-DD (CR)
  enteredAt: number;
  lastActiveAt: number;
  exitedAt?: number;
  durationMinutes: number;
  lastRoute?: string;
  isActive: boolean;
}

export interface PasanteActivityLog {
  id: string;
  timestamp: number;
  route: string;
  action: string;
  detail?: string;
}

export interface PasanteProgressEvidence {
  urlOrNote: string;
  checklistDone: boolean[];
  submittedAt: string;
}

export interface PasanteOnboardingProgress {
  completedModuleIds: string[];
  completedLessonIds: Record<string, string[]>;
  quizPassedIds: string[];
  watchedVideoIds: string[];
  watchedShortVideoIds?: string[];
  evidenceByModule: Record<string, PasanteProgressEvidence>;
  completedAllAt: string | null;
  streakDays: number;
}

export function mergePasanteProgress(
  a?: PasanteOnboardingProgress | null,
  b?: PasanteOnboardingProgress | null,
): PasanteOnboardingProgress {
  const completedModuleIds = Array.from(
    new Set([
      ...(a?.completedModuleIds || []),
      ...(b?.completedModuleIds || []),
    ]),
  );
  const quizPassedIds = Array.from(
    new Set([...(a?.quizPassedIds || []), ...(b?.quizPassedIds || [])]),
  );
  const watchedVideoIds = Array.from(
    new Set([...(a?.watchedVideoIds || []), ...(b?.watchedVideoIds || [])]),
  );
  const watchedShortVideoIds = Array.from(
    new Set([...(a?.watchedShortVideoIds || []), ...(b?.watchedShortVideoIds || [])])
  );
  const completedLessonIds: Record<string, string[]> = {};
  const lessonKeys = new Set([
    ...Object.keys(a?.completedLessonIds || {}),
    ...Object.keys(b?.completedLessonIds || {}),
  ]);
  for (const key of lessonKeys) {
    completedLessonIds[key] = Array.from(
      new Set([
        ...(a?.completedLessonIds?.[key] || []),
        ...(b?.completedLessonIds?.[key] || []),
      ]),
    );
  }
  const evidenceByModule: Record<string, PasanteProgressEvidence> = {
    ...(a?.evidenceByModule || {}),
    ...(b?.evidenceByModule || {}),
  };
  return {
    completedModuleIds,
    completedLessonIds,
    quizPassedIds,
    watchedVideoIds,
    watchedShortVideoIds,
    evidenceByModule,
    completedAllAt: a?.completedAllAt || b?.completedAllAt || null,
    streakDays: Math.max(a?.streakDays || 1, b?.streakDays || 1),
  };
}

export interface PasanteUser {
  id: string;
  name: string;
  email: string;
  birthdayProfile?: {
    fullName: string;
    email: string;
    birthDate: string;
    jobTitle: string;
    department: string;
    celebrationPreference:
      | "celebracion_empresa"
      | "saludo"
      | "sin_celebracion"
      | "dia_libre";
  };
  role: "pasante";
  status: UserStatus;
  department: string;
  project: string;
  rejectedDepartments?: string[];
  modulesCompleted: number;
  totalModules: number;
  streakDays: number;
  badgesCount: number;
  points: number;
  lastActivity: string;
  lastConnection: string;
  connectedToday: boolean;
  avatarColor: string;
  currentModuleTitle: string;
  overallPercent: number;
  lastSeenAt?: number;
  onboardingProgress?: PasanteOnboardingProgress;
  sessionHistory?: PasanteSessionLog[];
  activityHistory?: PasanteActivityLog[];
  moduleRoute: {
    id: string;
    title: string;
    status: "Aprobado" | "En curso" | "Bloqueado" | "Pendiente";
  }[];
}

export interface LeaderPermissions {
  viewModuleProgress: boolean;
  viewConnections: boolean;
  viewDeliveries: boolean;
  viewRanking: boolean;
  editModules: boolean;
  gradeInterns: boolean;
}

export interface LeaderUser {
  id: string;
  name: string;
  email: string;
  role: "lider";
  sector: SectorArea;
  status: "activo" | "bloqueado";
  assignedPasanteIds: string[];
  permissions: LeaderPermissions;
  accessExpiry: string;
  twoFactorActive: boolean;
  lastAccess: string;
}

export interface SuperAdminUser {
  id: string;
  name: string;
  email: string;
  role: "superadmin";
  twoFactorActive: boolean;
  lastAccess: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderEmail?: string;
  senderName: string;
  senderRole: UserRole;
  receiverId: string;
  receiverEmail?: string;
  receiverName: string;
  message: string;
  timestamp: string;
  read: boolean;
}

export interface ModuleDocument {
  id: string;
  title: string;
  docType:
    | "PDF / Guía"
    | "Plantilla"
    | "Repositorio"
    | "Video"
    | "Enlace"
    | "Otro";
  uploadWhere: string;
  why: string;
  fileName?: string;
  required: boolean;
}

export interface ModuleOverrideData {
  moduleId: string;
  department?: string;
  technology?: string;
  shortTitle?: string;
  whatInternLearns?: string;
  overview?: string;
  whyImportant?: string;
  videoUrl?: string;
  videoTitle?: string;
  practiceTitle?: string;
  practiceDescription?: string;
  practiceChecklist?: string[];
  lessons?: OnboardingModule["lessons"];
  quiz?: OnboardingModule["quiz"];
  customDocuments?: ModuleDocument[];
}

export interface EditableModule {
  id: string;
  orderNumber: string;
  technology: string;
  shortTitle: string;
  status: "Publicado" | "Borrador";
  department?: string;
  suggestedFormat: string;
  whatInternLearns: string;
  whyImportant?: string;
  documents?: ModuleDocument[];
  testToPerform?: {
    title: string;
    instructions: string;
    questionsCount: number;
    minPassingGrade: number;
  };
  challengeToFollow?: {
    title: string;
    steps: string;
    deliverableWhere: string;
  };
  lessons: {
    id: string;
    title: string;
    type: "video" | "guia";
    durationOrNote: string;
  }[];
  examQuestionsCount: number;
  minPassingGrade: number;
  badgeName: string;
}

export interface TaskChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface PasanteTask {
  id: string;
  pasanteId: string;
  department?: string;
  title: string;
  tag: string;
  section: "Para hoy" | "Esta semana" | "Entregadas";
  dueDate: string;
  reviewer: string;
  description: string;
  checklist?: TaskChecklistItem[];
  submissionLink?: string;
  noteForSupervisor?: string;
  status: "pendiente" | "entregado" | "aprobado" | "cambios_solicitados";
}

export interface SupervisorFeedback {
  id: string;
  pasanteId: string;
  title: string;
  moduleCode: string;
  score: number;
  status: "Aprobado" | "Cambios solicitados" | "En revisión";
  submittedTimeAgo: string;
  criteria: {
    works: number;
    cleanCode: number;
    bestPractices: number;
  };
  messages: {
    author: string;
    role: string;
    text: string;
    time: string;
    isIntern?: boolean;
  }[];
}

export interface AgendaEvent {
  id: string;
  date: string; // YYYY-MM-DD
  dayLabel?: string;
  time: string;
  title: string;
  description?: string;
  type: "actividad" | "entrega" | "mentoria" | "equipo" | "reunion";
  department: string;
  authorName: string;
  authorEmail: string;
  authorRole: "pasante" | "lider" | "superadmin";
  targetPasanteEmail?: string; // "all" o correo específico del pasante
  completed?: boolean;
  createdAt?: number;
  meeting?: MeetingDetails;
  participants?: MeetingParticipant[];
}

type MeetingResponse = "pending" | "accepted" | "declined" | "maybe";

interface MeetingParticipant {
  email: string;
  name: string;
  response: MeetingResponse;
  respondedAt?: number;
}

interface MeetingDetails {
  location?: string;
  meetingUrl?: string;
  durationMinutes?: number;
  reminderMinutes?: number[];
}

export interface RankingEntry {
  rank: number;
  name: string;
  email: string;
  modulesText: string;
  streakText: string;
  points: number;
  avatar: string;
}

export const INITIAL_DEPARTMENTS: string[] = [
  "Ingeniería - R&D",
  "Operaciones",
  "Comercial",
  "La Plaza",
  "Talento Humano",
  "Capital Humano",
  "Finanzas",
];

export const ALL_DEPARTMENTS_SECTOR = "Todos los departamentos";
export const FIXED_INGENIEROS_EMAIL = "ingenieros2026@gmail.com";
export const GLOBAL_SUPERVISOR_EMAIL = "supervisor@gmail.com";

export function isAllDepartmentsSector(department?: string | null): boolean {
  if (!department) return false;
  const normalized = department.trim().toLowerCase();
  return (
    normalized === "todos los departamentos" ||
    normalized === "todos" ||
    normalized === "all"
  );
}

export function isGlobalSupervisorEmail(email?: string | null): boolean {
  return (email || "").trim().toLowerCase() === GLOBAL_SUPERVISOR_EMAIL;
}

export function isFixedIngenierosEmail(email?: string | null): boolean {
  return (email || "").trim().toLowerCase() === FIXED_INGENIEROS_EMAIL;
}

export function isRndDepartment(department?: string | null): boolean {
  if (!department) return false;
  const normalized = department.trim().toLowerCase();
  return (
    normalized.includes("r&d") ||
    normalized.includes("research & development") ||
    normalized.includes("research and development")
  );
}

export function isCapitalHumanoDepartment(department?: string | null): boolean {
  if (!department) return false;
  const normalized = department.trim().toLowerCase();
  return (
    normalized.includes("capital humano") ||
    normalized.includes("talento humano") ||
    normalized === "capital"
  );
}

export function isLaPlazaDepartment(department?: string | null): boolean {
  if (!department) return false;
  const normalized = department.trim().toLowerCase();
  return (
    normalized.includes("la plaza") ||
    normalized.includes("lpd") ||
    normalized === "la plaza"
  );
}

export type AttendanceShift = "morning" | "afternoon";

export interface ControlSessionDateOverride {
  date: string; // YYYY-MM-DD (CR)
  morningControlTime: string; // HH:mm CR
  afternoonControlTime: string; // HH:mm CR
}

export interface ControlWeekdaySchedule {
  enabled: boolean;
  morningControlTime: string; // HH:mm CR
  afternoonControlTime: string; // HH:mm CR
}

export interface AttendanceConfig {
  morningEntryTime: string; // default "07:00"
  afternoonEntryTime: string; // default "13:00"
  windowBeforeMinutes: number; // default 15
  windowAfterMinutes: number; // default 15
  lateCutoffMinutes: number; // default 120
  exitTime: string; // default "15:00"
  morningControlTime: string; // default "10:50"
  afternoonControlTime: string; // default "15:50"
  controlWeekdaySchedules?: Record<string, ControlWeekdaySchedule>; // "1" Lun .. "5" Vie
  controlDateOverrides: ControlSessionDateOverride[];
  workingDays: number[]; // [1..5] (Lun..Vie)
  holidays: { date: string; label: string }[];
  updatedBy?: string;
  updatedAt?: number;
}

export interface AttendanceDailyCode {
  date: string; // YYYY-MM-DD (CR)
  shift: AttendanceShift;
  code: string;
  generatedAt: number;
  generatedBy: string;
}

export type LateMotivo =
  | "Transporte"
  | "Salud"
  | "Conectividad"
  | "Personal"
  | "Otro";

export interface AttendanceRecord {
  id: string;
  date: string; // YYYY-MM-DD (CR)
  shift: AttendanceShift;
  userEmail: string;
  userName: string;
  userRole: "pasante" | "lider" | "superadmin";
  department: string;
  checkInTimeCR: string; // HH:mm CR
  checkInLocalTime: string;
  status: "a_tiempo" | "tardia" | "horario_especial";
  delayMinutes: number;
  lateReasonCategory?: LateMotivo;
  lateReasonDetail?: string;
  specialSchedule?: boolean;
  specialScheduleDetail?: string;
  codeUsed?: string;
  createdAt: number;
}

export type AbsenceCategory =
  | "Estudio"
  | "Enfermedad"
  | "Personal"
  | "Técnico"
  | "Trabajo"
  | "Asueto"
  | "Sin especificar";

export interface AbsenceReport {
  id: string;
  collaboratorId?: string;
  date: string; // YYYY-MM-DD
  shift: "morning" | "afternoon" | "full_day" | "opcional";
  category: AbsenceCategory;
  cause: string;
  userEmail: string;
  userName: string;
  userRole: "pasante" | "lider" | "superadmin";
  department: string;
  attachmentName?: string;
  attachmentType?: string;
  attachmentDataUrl?: string;
  status: "pendiente" | "revisada";
  createdAt: number;
}

export interface SuggestionMailboxItem {
  id: string;
  collaboratorId?: string;
  type: "Sugerencia" | "Queja" | "Felicitación" | "Modificación / Mejora";
  topic: string;
  subject: string;
  message: string;
  isAnonymous: boolean;
  authorEmail?: string;
  authorName?: string;
  department?: string;
  attachmentName?: string;
  attachmentType?: string;
  attachmentDataUrl?: string;
  status: "nuevo" | "en_revision" | "atendido";
  createdAt: number;
}

export const INITIAL_PASANTES: PasanteUser[] = [];

export const INITIAL_LEADERS: LeaderUser[] = [
  {
    id: "lead-0",
    name: "Supervisor General",
    email: "supervisor@gmail.com",
    role: "lider",
    sector: ALL_DEPARTMENTS_SECTOR,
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
    twoFactorActive: true,
    lastAccess: "Activo",
  },
];

export const INITIAL_SUPER_ADMINS: SuperAdminUser[] = [
  {
    id: "sa-0",
    name: "Super Admin",
    email: "superadmin@gmail.com",
    role: "superadmin",
    twoFactorActive: true,
    lastAccess: "Activo",
  },
];

export const INITIAL_MODULES: EditableModule[] = [];

export const INITIAL_CHAT_MESSAGES: ChatMessage[] = [];

export const INITIAL_TASKS: PasanteTask[] = [];

export const INITIAL_FEEDBACKS: SupervisorFeedback[] = [];

export const INITIAL_AGENDA: AgendaEvent[] = [];

export const INITIAL_WEEKDAY_CONTROL_SCHEDULES: Record<
  string,
  ControlWeekdaySchedule
> = {
  "1": {
    enabled: true,
    morningControlTime: "10:50",
    afternoonControlTime: "15:50",
  },
  "2": {
    enabled: true,
    morningControlTime: "10:50",
    afternoonControlTime: "15:50",
  },
  "3": {
    enabled: true,
    morningControlTime: "10:50",
    afternoonControlTime: "15:50",
  },
  "4": {
    enabled: true,
    morningControlTime: "10:50",
    afternoonControlTime: "15:50",
  },
  "5": {
    enabled: true,
    morningControlTime: "10:50",
    afternoonControlTime: "15:50",
  },
};

export const INITIAL_ATTENDANCE_CONFIG: AttendanceConfig = {
  morningEntryTime: "07:00",
  afternoonEntryTime: "13:00",
  windowBeforeMinutes: 15,
  windowAfterMinutes: 15,
  lateCutoffMinutes: 120,
  exitTime: "15:00",
  morningControlTime: "10:50",
  afternoonControlTime: "15:50",
  controlWeekdaySchedules: INITIAL_WEEKDAY_CONTROL_SCHEDULES,
  controlDateOverrides: [],
  workingDays: [1, 2, 3, 4, 5],
  holidays: [],
};

export type SpecialScheduleGrantKind = "horario_especial" | "permiso";

export interface SpecialScheduleGrant {
  id: string;
  kind: SpecialScheduleGrantKind;
  targetEmail: string; // correo del colaborador o "all"
  targetName: string;
  targetDepartment: string;
  shift: AttendanceShift | "both";
  durationLabel?: string;
  startDate: string; // YYYY-MM-DD (CR)
  endDate: string; // YYYY-MM-DD (CR)
  justification: string;
  assignedByName: string;
  assignedByEmail: string;
  active: boolean;
  createdAt: number;
}

export const INITIAL_ATTENDANCE_CODES: AttendanceDailyCode[] = [];
export const INITIAL_ATTENDANCE_RECORDS: AttendanceRecord[] = [];
export const INITIAL_ABSENCES: AbsenceReport[] = [];
export const INITIAL_SUGGESTIONS: SuggestionMailboxItem[] = [];
export const INITIAL_SPECIAL_SCHEDULES: SpecialScheduleGrant[] = [];

export interface LiveAppState {
  version: number;
  updatedAt: number;
  lastResetAt?: number;
  departments: string[];
  pasantes: PasanteUser[];
  leaders: LeaderUser[];
  superAdmins: SuperAdminUser[];
  modules: EditableModule[];
  moduleOverrides: Record<string, ModuleOverrideData>;
  chatMessages: ChatMessage[];
  tasks: PasanteTask[];
  feedbacks: SupervisorFeedback[];
  agenda: AgendaEvent[];
  attendanceConfig?: AttendanceConfig;
  attendanceCodes?: AttendanceDailyCode[];
  attendanceRecords?: AttendanceRecord[];
  absences?: AbsenceReport[];
  suggestions?: SuggestionMailboxItem[];
  specialSchedules?: SpecialScheduleGrant[];
}
