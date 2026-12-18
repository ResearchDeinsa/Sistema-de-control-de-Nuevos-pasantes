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
  onboardingWeekConfirmed?: boolean;
  onboardingWeekConfirmedBy?: string;
  onboardingWeekConfirmedAt?: number;
  githubHandle?: string;
  phone?: string;
  bio?: string;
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
  "Plaza Digital",
  "Research and Developer",
  "Relaciones Corporativas",
  "Capital Humano",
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
    normalized.includes("research and development") ||
    normalized.includes("research and developer")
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

export function isRelacionesCorporativasDepartment(
  department?: string | null
): boolean {
  if (!department) return false;
  const normalized = department.trim().toLowerCase();
  return (
    normalized.includes("relaciones corporativas") ||
    normalized.includes("relaciones") ||
    normalized === "rc"
  );
}

export function isPlazaDigitalDepartment(department?: string | null): boolean {
  if (!department) return false;
  const normalized = department.trim().toLowerCase();
  return (
    normalized.includes("plaza digital") ||
    normalized.includes("la plaza") ||
    normalized.includes("lpd") ||
    normalized === "plaza"
  );
}

export const isLaPlazaDepartment = isPlazaDigitalDepartment;

export function normalizeFixedDepartment(department?: string | null): string {
  if (!department) return "";
  const trimmed = department.trim();
  if (!trimmed || trimmed.toLowerCase() === "sin asignar") return trimmed;
  if (isAllDepartmentsSector(trimmed)) return ALL_DEPARTMENTS_SECTOR;
  if (isPlazaDigitalDepartment(trimmed)) return "Plaza Digital";
  if (isRndDepartment(trimmed)) return "Research and Developer";
  if (isRelacionesCorporativasDepartment(trimmed)) return "Relaciones Corporativas";
  if (isCapitalHumanoDepartment(trimmed)) return "Capital Humano";
  return trimmed;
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

export interface LicitacionSubfase {
  id: string;
  order: number;
  code: string;
  title: string;
  entity?: string;
  priorityLabel?: string;
  category?: string;
  budgetLabel?: string;
  closingDateLabel?: string;
  closingAt?: number;
  aiHighlight?: string;
  portalUrl?: string;
  assignedToEmail?: string;
  assignedToName?: string;
  assignedByName?: string;
  assignedAt?: number;
  done: boolean;
  completedAt?: number;
  completedBy?: string;
}

export type LicitacionStatus = "sin_asignar" | "en_gestion" | "cerrada";
export type LicitacionSourceFolder = "INBOX" | "SPAM" | "PDF_MANUAL";

export interface LicitacionItem {
  id: string;
  code: string;
  title: string;
  entity: string;
  searchDateLabel?: string;
  portalOrSource: string;
  sourceFolder: LicitacionSourceFolder;
  fromEmail?: string;
  emailSubject?: string;
  emailUid?: string;
  receivedAt: number;
  status: LicitacionStatus;
  rescuedFromSpam: boolean;
  pdfFileName?: string;
  pdfSummary?: string;
  pdfDataUrl?: string;
  subfases: LicitacionSubfase[];
  alertPendingApproval: boolean;
  alertApprovedByName?: string;
  alertApprovedByEmail?: string;
  alertApprovedAt?: number;
  createdAt: number;
  updatedAt: number;
}

export interface WebmailSyncStatus {
  host: string;
  port: number;
  userEmail?: string;
  configured: boolean;
  lastCheckedAt?: number;
  lastSuccessAt?: number;
  lastError?: string | null;
  inboxCount: number;
  spamCount: number;
  lastInboxSubject?: string;
  lastSpamSubject?: string;
  seenEmailKeys: string[];
}

export type PolicyDocumentCategory =
  | "privacidad"
  | "incidentes"
  | "normativa";

export interface PolicyDocumentItem {
  id: string;
  category: PolicyDocumentCategory;
  title: string;
  description: string;
  contentText?: string;
  fileName?: string;
  fileType?: string;
  fileSizeLabel?: string;
  fileDataUrl?: string;
  versionLabel: string;
  updatedByName?: string;
  updatedByEmail?: string;
  updatedAt: number;
  isConfigured: boolean;
}

export const INITIAL_POLICY_DOCUMENTS: PolicyDocumentItem[] = [
  {
    id: "pol-privacidad",
    category: "privacidad",
    title: "Políticas de Privacidad de la Plataforma",
    description:
      "Lineamientos oficiales sobre tratamiento de datos personales, confidencialidad institucional y uso responsable de la plataforma.",
    contentText: "",
    versionLabel: "Pendiente de documento",
    updatedAt: 0,
    isConfigured: false,
  },
  {
    id: "pol-incidentes",
    category: "incidentes",
    title: "Plan de Gestión de Incidentes",
    description:
      "Protocolo institucional de identificación, notificación, contención, escalamiento y recuperación ante incidentes operativos o de seguridad.",
    contentText: "",
    versionLabel: "Pendiente de documento",
    updatedAt: 0,
    isConfigured: false,
  },
];

export const INITIAL_ATTENDANCE_CODES: AttendanceDailyCode[] = [];
export const INITIAL_ATTENDANCE_RECORDS: AttendanceRecord[] = [];
export const INITIAL_ABSENCES: AbsenceReport[] = [];
export const INITIAL_SUGGESTIONS: SuggestionMailboxItem[] = [];
export const INITIAL_SPECIAL_SCHEDULES: SpecialScheduleGrant[] = [];
export const INITIAL_LICITACIONES: LicitacionItem[] = [];
export const INITIAL_WEBMAIL_SYNC_STATUS: WebmailSyncStatus = {
  host: "mail.deinsaglobal.com",
  port: 993,
  configured: false,
  inboxCount: 0,
  spamCount: 0,
  seenEmailKeys: [],
};

export interface ZoomParticipantSegment {
  id: string;
  meetingId: string;
  instanceUuid: string;
  date: string; // YYYY-MM-DD (CR)
  participantName: string;
  userEmail?: string;
  zoomUserId?: string;
  joinTimeMs: number;
  leaveTimeMs: number;
  durationSeconds: number;
  durationMinutes: number;
  status?: string;
  deviceOrPlaceNote?: string;
  source: "zoom_api" | "zoom_csv";
}

export interface ZoomSyncStatus {
  meetingId: string;
  meetingUrl: string;
  configured: boolean;
  hostEmail?: string;
  lastCheckedAt?: number;
  lastSuccessAt?: number;
  lastError?: string | null;
  requiresPaidApiPlan?: boolean;
  instancesCount: number;
  segmentsCount: number;
}

export const INITIAL_ZOOM_SYNC_STATUS: ZoomSyncStatus = {
  meetingId: "81037616585",
  meetingUrl: "https://us06web.zoom.us/j/81037616585",
  configured: false,
  instancesCount: 0,
  segmentsCount: 0,
};

export interface ControlWheelEntry {
  id: string;
  date: string; // YYYY-MM-DD (CR)
  shift: AttendanceShift;
  personId: string;
  personName: string;
  personEmail: string;
  personRole: "lider" | "pasante";
  cycleNumber: number;
  selectedAt: number;
  selectedByName?: string;
  excused?: boolean;
  excuseReason?: string;
  excusedAt?: number;
  excusedByName?: string;
  replacedByName?: string;
}

export interface ControlWheelNote {
  id: string;
  authorName: string;
  authorEmail: string;
  text: string;
  createdAt: number;
}

export type PlatformFeedbackKind =
  | "error_bug"
  | "mejora_plataforma"
  | "nueva_seccion";

export type PlatformFeedbackStatus = "nuevo" | "revisado" | "resuelto";

export interface PlatformFeedbackItem {
  id: string;
  kind: PlatformFeedbackKind;
  authorName: string;
  authorEmail: string;
  authorRole: UserRole;
  department: string;
  affectedArea: string;
  requestedSectionName?: string;
  title: string;
  description: string;
  attachmentName?: string;
  attachmentType?: string;
  attachmentSizeLabel?: string;
  attachmentDataUrl?: string;
  status: PlatformFeedbackStatus;
  alertPendingApproval: boolean;
  alertApprovedByName?: string;
  alertApprovedAt?: number;
  createdAt: number;
  reviewedByName?: string;
  reviewedAt?: number;
}

export interface LiveAppState {
  version: number;
  updatedAt: number;
  lastResetAt?: number;
  licitacionesVersion?: number;
  policiesVersion?: number;
  splitStorageMigrated?: boolean;
  partialHeavyOmitted?: boolean;
  unchanged?: boolean;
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
  licitaciones?: LicitacionItem[];
  webmailSyncStatus?: WebmailSyncStatus;
  policyDocuments?: PolicyDocumentItem[];
  zoomSegments?: ZoomParticipantSegment[];
  zoomSyncStatus?: ZoomSyncStatus;
  zoomPersonAliases?: Record<string, string>;
  controlWheelHistory?: ControlWheelEntry[];
  controlWheelCycle?: number;
  controlWheelNotes?: ControlWheelNote[];
  platformFeedbacks?: PlatformFeedbackItem[];
  trelloProjects?: TrelloProject[];
  trelloCards?: TrelloCard[];
}

export interface TrelloPhases {
  inicio?: string;
  planificacion?: string;
  finalizacion?: string;
}

export type TrelloPhaseKey = keyof TrelloPhases;

export interface TrelloProject {
  id: string;
  nombre: string;
  box: string;
  titulo: string;
  detalle: string;
  aviso: string;
  asignados: { name: string; avatar: string; color: string }[];
}

export interface TrelloCard {
  id: string;
  title: string;
  projectId: string;
  description: string;
  columnId: "backlog" | "in_progress" | "review" | "done";
  assignees: {
    name: string;
    avatar: string;
    color: string;
    roleNotice?: string;
  }[];
  tags: { label: string; bg: string; text: string }[];
  checklist: {
    id: string;
    text: string;
    completed: boolean;
    dueDate?: string;
  }[];
  dueDate?: string;
  attachmentsCount?: number;
  featuredNotice?: string;
  phases?: TrelloPhases;
}

export const INITIAL_TRELLO_PROJECTS: TrelloProject[] = [
  {
    id: "crm",
    nombre: "CRM",
    box: "border-blue-100 bg-blue-50/40",
    titulo: "text-blue-900",
    detalle: "text-blue-700",
    aviso: "Gestión comercial y CRM interno",
    asignados: [],
  },
  {
    id: "onboarding",
    nombre: "Plataforma de aprendizaje (Onboarding)",
    box: "border-[#F05A28]/20 bg-[#F05A28]/5",
    titulo: "text-[#F05A28]",
    detalle: "text-neutral-700",
    aviso: "Plataforma de control de pasantes y aprendizaje técnico",
    asignados: [],
  },
];

export const INITIAL_TRELLO_CARDS: TrelloCard[] = [
  {
    id: "card-crm",
    title: "Proyecto CRM Corporativo Deinsa",
    projectId: "crm",
    description:
      "Diseño y construcción integral del sistema de CRM interno de Deinsa Global para gestión de clientes, prospectos comerciales, pipeline de ventas y analítica comercial.",
    columnId: "in_progress",
    assignees: [],
    tags: [
      { label: "CRM", bg: "bg-blue-100", text: "text-blue-800" },
      { label: "Supabase PostgreSQL", bg: "bg-teal-100", text: "text-teal-800" },
      { label: "Prioridad Alta", bg: "bg-rose-100", text: "text-rose-800" },
    ],
    checklist: [
      {
        id: "c1",
        text: "Modelado relacional de clientes, contactos y oportunidades",
        completed: true,
      },
      {
        id: "c2",
        text: "API REST y sincronización en Supabase",
        completed: true,
      },
      {
        id: "c3",
        text: "Panel de analítica y métricas de conversión",
        completed: false,
      },
    ],
    dueDate: "28 Nov 2026",
    attachmentsCount: 2,
  },
  {
    id: "card-onboarding",
    title: "Plataforma de Control de Pasantes (Sistema de Aprendizaje)",
    projectId: "onboarding",
    description:
      "Desarrollo integral del sistema de onboarding técnico para pasantes de Deinsa Global: módulos progresivos, control de asistencia, seguimiento y sincronización con Supabase.",
    columnId: "in_progress",
    assignees: [],
    tags: [
      { label: "Plataforma Onboarding", bg: "bg-orange-100", text: "text-orange-800" },
      { label: "Next.js 16", bg: "bg-neutral-800", text: "text-white" },
      { label: "En Producción", bg: "bg-emerald-100", text: "text-emerald-800" },
    ],
    checklist: [
      {
        id: "o1",
        text: "Persistencia unificada en Supabase en tiempo real",
        completed: true,
      },
      {
        id: "o2",
        text: "Control por departamentos y seguimiento en vivo",
        completed: true,
      },
    ],
    dueDate: "23 Nov 2026",
    attachmentsCount: 4,
  },
];
