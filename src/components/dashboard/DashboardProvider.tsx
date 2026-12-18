"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/src/lib/firebase/config";
import { completeGoogleRedirectResult } from "@/src/lib/firebase/authService";
import { signOutAdminSession } from "@/src/actions/adminAuth";
import { AdminStateService } from "@/src/services/adminStateService";
import {
  isFixedIngenierosEmail,
  mergePasanteProgress,
} from "@/src/services/adminTypes";
import {
  ONBOARDING_MODULES,
  type OnboardingModule,
} from "@/src/services/onboardingModules";
import {
  generateUniqueCertificateId,
  getFullName,
  type UserProfile,
} from "@/src/services/profileService";
import {
  type AppearanceTheme,
  usePlatformAppearance,
} from "@/src/components/shared/PlatformAppearanceProvider";

export type ModuleStatus = "completed" | "unlocked" | "locked";

export interface ModuleEvidence {
  urlOrNote: string;
  checklistDone: boolean[];
  submittedAt: string;
}

export interface OnboardingProgressState {
  completedModuleIds: string[];
  completedLessonIds: Record<string, string[]>;
  quizPassedIds: string[];
  watchedVideoIds: string[];
  watchedShortVideoIds?: string[];
  evidenceByModule: Record<string, ModuleEvidence>;
  completedAllAt: string | null;
  streakDays: number;
}

const DEFAULT_PROGRESS: OnboardingProgressState = {
  completedModuleIds: [],
  completedLessonIds: {},
  quizPassedIds: [],
  watchedVideoIds: [],
  watchedShortVideoIds: [],
  evidenceByModule: {},
  completedAllAt: null,
  streakDays: 1,
};

const INGENIEROS_VIEW_MODE_KEY = "deinsa_lap_ingenieros_view_mode";

function buildCompletedIngenierosProgress(): OnboardingProgressState {
  const allIds = ONBOARDING_MODULES.map((m) => m.id);
  const completedLessonIds: Record<string, string[]> = {};
  const evidenceByModule: Record<string, ModuleEvidence> = {};
  for (const mod of ONBOARDING_MODULES) {
    completedLessonIds[mod.id] = mod.lessons.map((l) => l.id);
    evidenceByModule[mod.id] = {
      urlOrNote:
        "Acreditado oficialmente por Supervisión de Ingeniería R&D Deinsa Global.",
      checklistDone: mod.practiceChecklist.map(() => true),
      submittedAt: "2026-12-01T12:00:00.000Z",
    };
  }
  return {
    completedModuleIds: allIds,
    completedLessonIds,
    quizPassedIds: allIds,
    watchedVideoIds: allIds,
    watchedShortVideoIds: allIds,
    evidenceByModule,
    completedAllAt: "2026-12-01T12:00:00.000Z",
    streakDays: 8,
  };
}

const COMPLETED_INGENIEROS_PROGRESS = buildCompletedIngenierosProgress();

const listeners = new Set<() => void>();

function emitStorageChange() {
  listeners.forEach((listener) => listener());
}

function subscribeStorage(callback: () => void) {
  listeners.add(callback);
  const onStorage = () => callback();
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

function getStorageKey(userId: string, suffix: string): string {
  return `deinsa_lap_${userId}_${suffix}`;
}

function readRawStorage(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeRawStorage(key: string, value: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (value === null) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, value);
    }
    emitStorageChange();
  } catch {
    // Ignorar errores de cuota de almacenamiento
  }
}

function parseProgress(raw: string | null): OnboardingProgressState {
  if (!raw) return DEFAULT_PROGRESS;
  try {
    const parsed = JSON.parse(raw) as Partial<OnboardingProgressState>;
    return {
      completedModuleIds: Array.isArray(parsed.completedModuleIds)
        ? parsed.completedModuleIds
        : [],
      completedLessonIds:
        parsed.completedLessonIds && typeof parsed.completedLessonIds === "object"
          ? parsed.completedLessonIds
          : {},
      quizPassedIds: Array.isArray(parsed.quizPassedIds)
        ? parsed.quizPassedIds
        : [],
      watchedVideoIds: Array.isArray(parsed.watchedVideoIds)
        ? parsed.watchedVideoIds
        : [],
      watchedShortVideoIds: Array.isArray(parsed.watchedShortVideoIds)
        ? parsed.watchedShortVideoIds
        : [],
      evidenceByModule:
        parsed.evidenceByModule && typeof parsed.evidenceByModule === "object"
          ? parsed.evidenceByModule
          : {},
      completedAllAt:
        typeof parsed.completedAllAt === "string" ? parsed.completedAllAt : null,
      streakDays:
        typeof parsed.streakDays === "number" && parsed.streakDays > 0
          ? parsed.streakDays
          : 1,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export type IngenierosViewMode = "completed" | "incomplete";

interface DashboardContextValue {
  profile: UserProfile;
  appearanceTheme: AppearanceTheme;
  setAppearanceTheme: (theme: AppearanceTheme) => boolean;
  authenticated: boolean;
  sessionResolved: boolean;
  isAuthorizedSession: boolean;
  isSuperAdminPreview: boolean;
  isFixedIngenieros: boolean;
  ingenierosViewMode: IngenierosViewMode;
  setIngenierosViewMode: (mode: IngenierosViewMode) => void;
  resetIngenierosIncompleteProgress: () => void;
  progress: OnboardingProgressState;
  completedCount: number;
  totalModules: number;
  overallProgressPercent: number;
  allModulesCompleted: boolean;
  activeModule: OnboardingModule;
  certificateId: string;
  getModuleStatus: (moduleId: string) => ModuleStatus;
  getModuleProgressPercent: (mod: OnboardingModule) => number;
  toggleLessonComplete: (moduleId: string, lessonId: string) => void;
  toggleVideoWatched: (moduleId: string) => void;
  toggleShortWatched: (moduleId: string) => void;
  markQuizPassed: (moduleId: string) => void;
  completeModule: (
    moduleId: string,
    evidence: { urlOrNote: string; checklistDone: boolean[] }
  ) => void;
  updateProfileState: (nextProfile: UserProfile) => void;
  clearLocalSession: () => void;
}

const DashboardContext = createContext<DashboardContextValue | null>(null);

interface DashboardProviderProps {
  initialProfile: UserProfile;
  authenticated: boolean;
  isSuperAdminPreview?: boolean;
  children: React.ReactNode;
}

export function DashboardProvider({
  initialProfile,
  authenticated,
  isSuperAdminPreview = false,
  children,
}: DashboardProviderProps) {
  const router = useRouter();
  const { appearanceTheme, setAppearanceTheme } = usePlatformAppearance();
  const storedUserId = useSyncExternalStore(
    subscribeStorage,
    () => readRawStorage("deinsa_lap_current_user_id"),
    () => null
  );
  const storedUserEmail = useSyncExternalStore(
    subscribeStorage,
    () => readRawStorage("deinsa_lap_current_user_email"),
    () => null
  );
  const rawViewMode = useSyncExternalStore(
    subscribeStorage,
    () => readRawStorage(INGENIEROS_VIEW_MODE_KEY),
    () => "completed"
  );

  const activeUserId = storedUserId || initialProfile.id;
  const isFixedIngenieros =
    !isSuperAdminPreview &&
    (isFixedIngenierosEmail(storedUserEmail) ||
      isFixedIngenierosEmail(initialProfile.email) ||
      activeUserId === "usr_admin_ingenieros2026");

  const [firebaseAuthChecked, setFirebaseAuthChecked] = useState(false);
  const [firebasePasanteSignedIn, setFirebasePasanteSignedIn] = useState(false);

  const ingenierosViewMode: IngenierosViewMode =
    rawViewMode === "incomplete" ? "incomplete" : "completed";

  const isAuthorizedSession =
    authenticated ||
    isSuperAdminPreview ||
    isFixedIngenieros ||
    firebasePasanteSignedIn;

  const sessionResolved =
    authenticated ||
    isSuperAdminPreview ||
    isFixedIngenieros ||
    firebaseAuthChecked;

  const progressKey = getStorageKey(
    activeUserId,
    isFixedIngenieros && ingenierosViewMode === "incomplete"
      ? "progress_incomplete_v1"
      : "progress_v1"
  );
  const profileKey = getStorageKey(activeUserId, "profile_v1");

  const rawProgress = useSyncExternalStore(
    subscribeStorage,
    () => readRawStorage(progressKey),
    () => null
  );

  const rawProfile = useSyncExternalStore(
    subscribeStorage,
    () => readRawStorage(profileKey),
    () => null
  );

  const progress = useMemo(() => {
    if (isFixedIngenieros && ingenierosViewMode === "completed") {
      if (!rawProgress) return COMPLETED_INGENIEROS_PROGRESS;
      const parsed = parseProgress(rawProgress);
      return parsed.completedModuleIds.length === ONBOARDING_MODULES.length
        ? parsed
        : COMPLETED_INGENIEROS_PROGRESS;
    }
    return parseProgress(rawProgress);
  }, [ingenierosViewMode, isFixedIngenieros, rawProgress]);

  const setIngenierosViewMode = useCallback((mode: IngenierosViewMode) => {
    writeRawStorage(INGENIEROS_VIEW_MODE_KEY, mode);
  }, []);

  const resetIngenierosIncompleteProgress = useCallback(() => {
    writeRawStorage(getStorageKey(activeUserId, "progress_incomplete_v1"), null);
  }, [activeUserId]);

  const profile = useMemo<UserProfile>(() => {
    if (!rawProfile) return initialProfile;
    try {
      const parsed = JSON.parse(rawProfile) as Partial<UserProfile>;
      return {
        ...initialProfile,
        ...parsed,
        id: initialProfile.id,
      };
    } catch {
      return initialProfile;
    }
  }, [initialProfile, rawProfile]);

  const ensuredSessionEmailsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    void completeGoogleRedirectResult();
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser?.email && typeof window !== "undefined") {
        const cleanEmail = fbUser.email.trim().toLowerCase();
        const cachedIsLeader = AdminStateService.getLeaders().some(
          (l) => l.email.toLowerCase() === cleanEmail
        );
        if (
          cleanEmail === "supervisor@gmail.com" ||
          cleanEmail === "superadmin@gmail.com" ||
          cachedIsLeader
        ) {
          setFirebasePasanteSignedIn(false);
          setFirebaseAuthChecked(true);
          return;
        }
        if (isSuperAdminPreview) {
          setFirebaseAuthChecked(true);
          void signOutAdminSession().then(() => {
            router.refresh();
          });
          return;
        }

        void AdminStateService.syncFromServer().then((state) => {
          const leadersList = state?.leaders || AdminStateService.getLeaders();
          const isLeader = leadersList.some(
            (l) => l.email.toLowerCase() === cleanEmail
          );
          if (isLeader) {
            setFirebasePasanteSignedIn(false);
            setFirebaseAuthChecked(true);
            return;
          }

          window.localStorage.setItem("deinsa_lap_current_user_id", fbUser.uid);
          window.localStorage.setItem("deinsa_lap_current_user_email", cleanEmail);
          window.dispatchEvent(new Event("deinsa_appearance_identity_changed"));
          setFirebasePasanteSignedIn(true);
          setFirebaseAuthChecked(true);
          emitStorageChange();

          const existingProfileKey = getStorageKey(fbUser.uid, "profile_v1");
          if (!readRawStorage(existingProfileKey)) {
            const parts = (fbUser.displayName || "").trim().split(" ");
            const newProfile: UserProfile = {
              ...initialProfile,
              id: fbUser.uid,
              firstName: parts[0] || cleanEmail.split("@")[0] || "Pasante",
              lastName: parts.slice(1).join(" ") || "Deinsa",
              email: cleanEmail,
            };
            writeRawStorage(existingProfileKey, JSON.stringify(newProfile));
          }

          if (!state) return;
          const isLeaderAccount = state.leaders.some(
            (l) => l.email.toLowerCase() === cleanEmail
          );
          if (isLeaderAccount) return;
          ensuredSessionEmailsRef.current.add(cleanEmail);
          const list = state.pasantes;
          const exists = list.some(
            (p) => p.email.toLowerCase() === cleanEmail
          );
          if (!exists) {
            void AdminStateService.registerNewPasanteAndSync(
              fbUser.displayName || cleanEmail.split("@")[0] || "Pasante",
              cleanEmail
            );
          }
        });
      } else {
        setFirebasePasanteSignedIn(false);
        setFirebaseAuthChecked(true);
        if (
          typeof window !== "undefined" &&
          !authenticated &&
          !isSuperAdminPreview &&
          !isFixedIngenieros
        ) {
          const currEmail = window.localStorage
            .getItem("deinsa_lap_current_user_email")
            ?.toLowerCase();
          if (!currEmail || currEmail === "pasante@deinsaglobal.com") {
            window.localStorage.removeItem("deinsa_lap_current_user_id");
            window.localStorage.removeItem("deinsa_lap_current_user_email");
            emitStorageChange();
          }
        }
      }
    });
    return () => unsub();
  }, [
    authenticated,
    initialProfile,
    isFixedIngenieros,
    isSuperAdminPreview,
    router,
  ]);

  useEffect(() => {
    if (!sessionResolved || !isAuthorizedSession || isSuperAdminPreview || isFixedIngenieros) {
      return;
    }
    if (typeof window === "undefined") return;
    const cleanEmail = (
      storedUserEmail ||
      window.localStorage.getItem("deinsa_lap_current_user_email") ||
      profile.email ||
      ""
    )
      .trim()
      .toLowerCase();

    if (
      !cleanEmail ||
      cleanEmail === "pasante@deinsaglobal.com" ||
      cleanEmail === "supervisor@gmail.com" ||
      cleanEmail === "superadmin@gmail.com" ||
      ensuredSessionEmailsRef.current.has(cleanEmail)
    ) {
      return;
    }

    let cancelled = false;
    void AdminStateService.syncFromServer().then((state) => {
      if (cancelled || !state) return;
      ensuredSessionEmailsRef.current.add(cleanEmail);
      const isLeader = state.leaders.some(
        (l) => l.email.toLowerCase() === cleanEmail
      );
      if (isLeader) return;
      const exists = state.pasantes.some(
        (p) => p.email.toLowerCase() === cleanEmail
      );
      if (!exists) {
        const displayName = getFullName(profile) || cleanEmail.split("@")[0] || "Pasante";
        void AdminStateService.registerNewPasanteAndSync(displayName, cleanEmail);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    isAuthorizedSession,
    isFixedIngenieros,
    isSuperAdminPreview,
    profile,
    sessionResolved,
    storedUserEmail,
  ]);

  useEffect(() => {
    if (
      !isAuthorizedSession ||
      isSuperAdminPreview ||
      (isFixedIngenieros && ingenierosViewMode === "incomplete")
    ) {
      return;
    }
    const syncRemoteProgress = () => {
      if (typeof window === "undefined") return;
      const email = (
        storedUserEmail ||
        window.localStorage.getItem("deinsa_lap_current_user_email") ||
        profile.email ||
        ""
      )
        .trim()
        .toLowerCase();
      if (!email || email === "pasante@deinsaglobal.com") return;
      const found = AdminStateService.getPasantes().find(
        (p) => p.email.toLowerCase() === email
      );
      if (!found?.onboardingProgress) return;
      const local = parseProgress(readRawStorage(progressKey));
      const merged = mergePasanteProgress(local, found.onboardingProgress);
      const localJson = JSON.stringify(local);
      const mergedJson = JSON.stringify(merged);
      if (localJson !== mergedJson) {
        writeRawStorage(progressKey, mergedJson);
      }
    };
    syncRemoteProgress();
    return AdminStateService.subscribeLiveState(syncRemoteProgress, 1800);
  }, [
    ingenierosViewMode,
    isAuthorizedSession,
    isFixedIngenieros,
    isSuperAdminPreview,
    profile.email,
    progressKey,
    storedUserEmail,
  ]);

  const persistProgress = useCallback(
    (next: OnboardingProgressState) => {
      writeRawStorage(progressKey, JSON.stringify(next));

      if (
        !isSuperAdminPreview &&
        !(isFixedIngenieros && ingenierosViewMode === "incomplete") &&
        typeof window !== "undefined"
      ) {
        const storedEmail =
          window.localStorage.getItem("deinsa_lap_current_user_email") ||
          profile.email;
        if (storedEmail && storedEmail !== "pasante@deinsaglobal.com") {
          const calcPercent = (mod: OnboardingModule) => {
            if (next.completedModuleIds.includes(mod.id)) return 100;
            const modIdx = ONBOARDING_MODULES.findIndex((m) => m.id === mod.id);
            const unlocked =
              modIdx <= 0 ||
              next.completedModuleIds.includes(ONBOARDING_MODULES[modIdx - 1].id);
            if (!unlocked) return 0;
            const doneL = next.completedLessonIds[mod.id]?.length ?? 0;
            const lScore = (doneL / Math.max(1, mod.lessons.length)) * 40;
            const qScore = next.quizPassedIds.includes(mod.id) ? 35 : 0;
            const vScore = (next.watchedVideoIds ?? []).includes(mod.id) ? 25 : 0;
            return Math.min(99, Math.round(lScore + qScore + vScore));
          };

          const totalSum = ONBOARDING_MODULES.reduce(
            (acc, m) => acc + calcPercent(m),
            0
          );
          const overallPercent = Math.round(totalSum / ONBOARDING_MODULES.length);
          const modulesCompleted = next.completedModuleIds.length;
          const nextActive =
            ONBOARDING_MODULES.find(
              (m) => !next.completedModuleIds.includes(m.id)
            ) || ONBOARDING_MODULES[ONBOARDING_MODULES.length - 1];

          AdminStateService.syncPasanteProgress({
            email: storedEmail,
            modulesCompleted,
            overallPercent,
            badgesCount: modulesCompleted,
            points: 50 + modulesCompleted * 40 + next.quizPassedIds.length * 15,
            currentModuleTitle: nextActive.technology,
            onboardingProgress: next,
            moduleRoute: ONBOARDING_MODULES.map((m, idx) => {
              const isDone = next.completedModuleIds.includes(m.id);
              const isPrevDone =
                idx === 0 ||
                next.completedModuleIds.includes(ONBOARDING_MODULES[idx - 1].id);
              return {
                id: String(m.order),
                title: m.shortTitle,
                status: isDone ? "Aprobado" : isPrevDone ? "En curso" : "Pendiente",
              };
            }),
          });
        }
      }
    },
    [ingenierosViewMode, isFixedIngenieros, isSuperAdminPreview, profile.email, progressKey]
  );

  const getModuleStatus = useCallback(
    (moduleId: string): ModuleStatus => {
      if (progress.completedModuleIds.includes(moduleId)) {
        return "completed";
      }
      if (isSuperAdminPreview) {
        return "unlocked";
      }
      const modIndex = ONBOARDING_MODULES.findIndex((m) => m.id === moduleId);
      if (modIndex <= 0) {
        return "unlocked";
      }
      const prevModule = ONBOARDING_MODULES[modIndex - 1];
      if (progress.completedModuleIds.includes(prevModule.id)) {
        return "unlocked";
      }
      return "locked";
    },
    [isSuperAdminPreview, progress.completedModuleIds]
  );

  const getModuleProgressPercent = useCallback(
    (mod: OnboardingModule): number => {
      const status = getModuleStatus(mod.id);
      if (status === "completed") return 100;
      if (status === "locked") return 0;

      const doneLessons = progress.completedLessonIds[mod.id]?.length ?? 0;
      const totalLessons = Math.max(1, mod.lessons.length);
      const lessonsScore = (doneLessons / totalLessons) * 40;
      const quizScore =
        mod.quiz.length === 0 || progress.quizPassedIds.includes(mod.id)
          ? 35
          : 0;
      const isVideoWatched = (progress.watchedVideoIds ?? []).includes(mod.id);
      const videoScore = isVideoWatched ? 25 : 0;

      return Math.min(99, Math.round(lessonsScore + quizScore + videoScore));
    },
    [
      getModuleStatus,
      progress.completedLessonIds,
      progress.quizPassedIds,
      progress.watchedVideoIds,
    ]
  );

  const toggleVideoWatched = useCallback(
    (moduleId: string) => {
      const currentProgress = parseProgress(readRawStorage(progressKey));
      const current = currentProgress.watchedVideoIds ?? [];
      const exists = current.includes(moduleId);
      const updated = exists
        ? current.filter((id) => id !== moduleId)
        : [...current, moduleId];
      persistProgress({
        ...currentProgress,
        watchedVideoIds: updated,
      });
    },
    [persistProgress, progressKey]
  );

  const toggleShortWatched = useCallback(
    (moduleId: string) => {
      const currentProgress = parseProgress(readRawStorage(progressKey));
      const current = currentProgress.watchedShortVideoIds ?? [];
      const exists = current.includes(moduleId);
      const updated = exists
        ? current.filter((id) => id !== moduleId)
        : [...current, moduleId];
      persistProgress({
        ...currentProgress,
        watchedShortVideoIds: updated,
      });
    },
    [persistProgress, progressKey]
  );

  const toggleLessonComplete = useCallback(
    (moduleId: string, lessonId: string) => {
      const currentProgress = parseProgress(readRawStorage(progressKey));
      const current = currentProgress.completedLessonIds[moduleId] ?? [];
      const exists = current.includes(lessonId);
      const updated = exists
        ? current.filter((id) => id !== lessonId)
        : [...current, lessonId];
      persistProgress({
        ...currentProgress,
        completedLessonIds: {
          ...currentProgress.completedLessonIds,
          [moduleId]: updated,
        },
      });
    },
    [persistProgress, progressKey]
  );

  const markQuizPassed = useCallback(
    (moduleId: string) => {
      const currentProgress = parseProgress(readRawStorage(progressKey));
      if (currentProgress.quizPassedIds.includes(moduleId)) return;
      persistProgress({
        ...currentProgress,
        quizPassedIds: [...currentProgress.quizPassedIds, moduleId],
      });
    },
    [persistProgress, progressKey]
  );

  const completeModule = useCallback(
    (
      moduleId: string,
      evidence: { urlOrNote: string; checklistDone: boolean[] }
    ) => {
      const currentProgress = parseProgress(readRawStorage(progressKey));
      const mergedMod = AdminStateService.getMergedOnboardingModules().find(
        (m) => m.id === moduleId
      );
      const mod =
        mergedMod ?? ONBOARDING_MODULES.find((m) => m.id === moduleId);
      const allLessonIds = mod ? mod.lessons.map((l) => l.id) : [];
      const nextCompleted = Array.from(
        new Set([...currentProgress.completedModuleIds, moduleId])
      );
      const allDone = nextCompleted.length === ONBOARDING_MODULES.length;

      persistProgress({
        ...currentProgress,
        completedModuleIds: nextCompleted,
        completedLessonIds: {
          ...currentProgress.completedLessonIds,
          [moduleId]: allLessonIds,
        },
        quizPassedIds: currentProgress.quizPassedIds.includes(moduleId)
          ? currentProgress.quizPassedIds
          : [...currentProgress.quizPassedIds, moduleId],
        evidenceByModule: {
          ...currentProgress.evidenceByModule,
          [moduleId]: {
            urlOrNote: evidence.urlOrNote.trim(),
            checklistDone: evidence.checklistDone,
            submittedAt: new Date().toISOString(),
          },
        },
        completedAllAt: allDone
          ? currentProgress.completedAllAt ?? new Date().toISOString()
          : currentProgress.completedAllAt,
        streakDays: Math.min(
          7,
          Math.max(currentProgress.streakDays, nextCompleted.length)
        ),
      });
    },
    [persistProgress, progressKey]
  );

  const updateProfileState = useCallback(
    (nextProfile: UserProfile) => {
      writeRawStorage(profileKey, JSON.stringify(nextProfile));
    },
    [profileKey]
  );

  const clearLocalSession = useCallback(() => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("deinsa_lap_current_user_id");
      window.localStorage.removeItem("deinsa_lap_current_user_email");
    }
    writeRawStorage(profileKey, null);
  }, [profileKey]);

  const totalModules = ONBOARDING_MODULES.length;
  const completedCount = progress.completedModuleIds.length;
  const allModulesCompleted = completedCount === totalModules;

  const overallProgressPercent = useMemo(() => {
    const sum = ONBOARDING_MODULES.reduce(
      (acc, mod) => acc + getModuleProgressPercent(mod),
      0
    );
    return Math.round(sum / totalModules);
  }, [getModuleProgressPercent, totalModules]);

  const activeModule = useMemo(() => {
    const firstUnlocked = ONBOARDING_MODULES.find(
      (mod) => getModuleStatus(mod.id) === "unlocked"
    );
    return firstUnlocked ?? ONBOARDING_MODULES[ONBOARDING_MODULES.length - 1];
  }, [getModuleStatus]);

  const certificateId = useMemo(() => {
    return generateUniqueCertificateId(
      profile.id,
      getFullName(profile),
      progress.completedAllAt ?? undefined
    );
  }, [profile, progress.completedAllAt]);

  const value = useMemo<DashboardContextValue>(
    () => ({
      profile,
      appearanceTheme,
      setAppearanceTheme,
      authenticated,
      sessionResolved,
      isAuthorizedSession,
      isSuperAdminPreview,
      isFixedIngenieros,
      ingenierosViewMode,
      setIngenierosViewMode,
      resetIngenierosIncompleteProgress,
      progress,
      completedCount,
      totalModules,
      overallProgressPercent,
      allModulesCompleted,
      activeModule,
      certificateId,
      getModuleStatus,
      getModuleProgressPercent,
      toggleLessonComplete,
      toggleVideoWatched,
      toggleShortWatched,
      markQuizPassed,
      completeModule,
      updateProfileState,
      clearLocalSession,
    }),
    [
      activeModule,
      allModulesCompleted,
      appearanceTheme,
      authenticated,
      certificateId,
      clearLocalSession,
      completeModule,
      completedCount,
      getModuleProgressPercent,
      getModuleStatus,
      ingenierosViewMode,
      isAuthorizedSession,
      isFixedIngenieros,
      isSuperAdminPreview,
      markQuizPassed,
      overallProgressPercent,
      profile,
      progress,
      resetIngenierosIncompleteProgress,
      sessionResolved,
      setAppearanceTheme,
      setIngenierosViewMode,
      toggleLessonComplete,
      toggleVideoWatched,
      toggleShortWatched,
      totalModules,
      updateProfileState,
    ]
  );

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) {
    throw new Error("useDashboard debe usarse dentro de DashboardProvider");
  }
  return ctx;
}
