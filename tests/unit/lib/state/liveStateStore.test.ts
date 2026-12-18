import { beforeEach, describe, expect, it, vi } from "vitest";

const fsMock = vi.hoisted(() => ({
  accessSync: vi.fn(),
  constants: { W_OK: 2 },
  existsSync: vi.fn(() => true),
  readFileSync: vi.fn(),
  writeFileSync: vi.fn(),
  renameSync: vi.fn(),
  unlinkSync: vi.fn(),
}));

vi.mock("fs", () => ({ default: fsMock }));

import {
  applyLiveAction,
  resetLiveState,
} from "@/src/lib/state/liveStateStore";
import { getModuleBySlug } from "@/src/services/onboardingModules";

const TEST_EMAIL = "ana.pruebas@example.com";
const EXAMPLE_PASANTE_EMAIL = "pasante@deinsaglobal.com";
const TEST_MODULE_IDS = [
  "github",
  "react-nextjs",
  "nodejs-express",
  "supabase-firebase",
].map((slug) => {
  const learningModule = getModuleBySlug(slug);
  if (!learningModule) {
    throw new Error(`No existe el módulo requerido para la prueba: ${slug}`);
  }
  return learningModule.id;
});

function registerTestPasante() {
  return applyLiveAction({
    type: "register_pasante",
    id: "pasante-pruebas",
    name: "Ana Pruebas",
    email: TEST_EMAIL,
  });
}

function createProgress(completedModuleIds: string[]) {
  return {
    completedModuleIds,
    completedLessonIds: {},
    quizPassedIds: [],
    watchedVideoIds: [],
    watchedShortVideoIds: [],
    evidenceByModule: {},
    completedAllAt: null,
    streakDays: 1,
  };
}

function syncProgress(overrides: {
  modulesCompleted?: number;
  overallPercent?: number;
  badgesCount?: number;
  points?: number;
  currentModuleTitle?: string;
  completedModuleIds?: string[];
} = {}) {
  return applyLiveAction({
    type: "sync_pasante_progress",
    email: TEST_EMAIL,
    modulesCompleted: overrides.modulesCompleted ?? 2,
    overallPercent: overrides.overallPercent ?? 25,
    badgesCount: overrides.badgesCount ?? 2,
    points: overrides.points ?? 100,
    currentModuleTitle: overrides.currentModuleTitle ?? "Node.js",
    moduleRoute: [
      { id: "1", title: "GitHub", status: "Aprobado" },
      { id: "2", title: "React / Next.js", status: "En curso" },
    ],
    onboardingProgress: createProgress(
      overrides.completedModuleIds ?? TEST_MODULE_IDS.slice(0, 2),
    ),
  });
}

describe("Estado compartido y avance del pasante", () => {
  beforeEach(() => {
    resetLiveState();
    vi.clearAllMocks();
  });

  it("registra al pasante con correo normalizado y estado inicial pendiente", () => {
    const state = applyLiveAction({
      type: "register_pasante",
      id: "pasante-pruebas",
      name: "  Ana Pruebas  ",
      email: "  ANA.PRUEBAS@EXAMPLE.COM ",
    });
    const pasante = state.pasantes.find((item) => item.email === TEST_EMAIL);

    expect(pasante).toMatchObject({
      id: "pasante-pruebas",
      name: "Ana Pruebas",
      email: TEST_EMAIL,
      role: "pasante",
      status: "pendiente_departamento",
      department: "Sin asignar",
      project: "Sin asignar",
      modulesCompleted: 0,
      overallPercent: 0,
      points: 50,
    });
  });

  it("persiste el estado cuando registra un pasante", () => {
    applyLiveAction({
      type: "register_pasante",
      id: "pasante-pruebas",
      name: "Ana Pruebas",
      email: TEST_EMAIL,
    });

    expect(fsMock.writeFileSync).toHaveBeenCalled();
    expect(fsMock.renameSync).toHaveBeenCalled();
  });

  it("no duplica ni sobrescribe los datos de un pasante ya registrado", () => {
    let state = registerTestPasante();

    state = applyLiveAction({
      type: "register_pasante",
      id: "otro-id",
      name: "Otro nombre",
      email: ` ${TEST_EMAIL.toUpperCase()} `,
    });

    expect(
      state.pasantes.filter((item) => item.email === TEST_EMAIL),
    ).toHaveLength(1);
    expect(
      state.pasantes.find((item) => item.email === TEST_EMAIL),
    ).toMatchObject({
      id: "pasante-pruebas",
      name: "Ana Pruebas",
    });
  });

  it("ignora el correo reservado de ejemplo", () => {
    const state = applyLiveAction({
      type: "register_pasante",
      name: "Cuenta genérica",
      email: EXAMPLE_PASANTE_EMAIL,
    });

    expect(
      state.pasantes.some((item) => item.email === EXAMPLE_PASANTE_EMAIL),
    ).toBe(false);
  });

  it("deriva módulos completados e insignias desde el progreso", () => {
    registerTestPasante();
    const state = syncProgress({
      modulesCompleted: 1,
      overallPercent: 20,
      badgesCount: 0,
      points: 80,
    });

    const pasante = state.pasantes.find(
      (item) => item.email === TEST_EMAIL,
    );

    expect(pasante).toMatchObject({
      modulesCompleted: 2,
      overallPercent: 20,
      badgesCount: 2,
      points: 80,
      currentModuleTitle: "Node.js",
      onboardingProgress: {
        completedModuleIds: TEST_MODULE_IDS.slice(0, 2),
      },
    });
  });

  it("no permite que una sincronización atrasada reduzca las métricas de avance", () => {
    registerTestPasante();
    syncProgress({
      modulesCompleted: 3,
      overallPercent: 45,
      badgesCount: 3,
      points: 150,
      currentModuleTitle: "Supabase",
      completedModuleIds: TEST_MODULE_IDS.slice(0, 3),
    });

    const state = syncProgress({
      modulesCompleted: 1,
      overallPercent: 10,
      badgesCount: 1,
      points: 60,
      currentModuleTitle: "GitHub",
      completedModuleIds: [TEST_MODULE_IDS[3]],
    });

    const pasante = state.pasantes.find(
      (item) => item.email === TEST_EMAIL,
    );

    expect(pasante).toMatchObject({
      modulesCompleted: 3,
      overallPercent: 45,
      badgesCount: 3,
      points: 150,
      currentModuleTitle: "Supabase",
      onboardingProgress: {
        completedModuleIds: TEST_MODULE_IDS,
      },
    });
  });

  it("ignora la sincronización de avance para un correo no registrado", () => {
    const stateBefore = resetLiveState().pasantes.map((item) => item.id);

    const stateAfter = applyLiveAction({
      type: "sync_pasante_progress",
      email: "desconocido@example.com",
      modulesCompleted: 1,
      overallPercent: 10,
      badgesCount: 1,
      points: 60,
      currentModuleTitle: "GitHub",
      moduleRoute: [],
    });

    expect(stateAfter.pasantes.map((item) => item.id)).toEqual(stateBefore);
  });
});
