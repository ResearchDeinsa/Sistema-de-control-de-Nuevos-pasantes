import { describe, expect, it } from "vitest";
import {
  mergePasanteProgress,
  type PasanteOnboardingProgress,
} from "../../../src/services/adminTypes";

function progress(
  overrides: Partial<PasanteOnboardingProgress> = {},
): PasanteOnboardingProgress {
  return {
    completedModuleIds: [],
    completedLessonIds: {},
    quizPassedIds: [],
    watchedVideoIds: [],
    watchedShortVideoIds: [],
    evidenceByModule: {},
    completedAllAt: null,
    streakDays: 0,
    ...overrides,
  };
}

describe("Combinación del progreso del pasante", () => {
  it("combina avances únicos y prioriza el segundo origen en los conflictos", () => {
    const older = progress({
      completedModuleIds: ["mod-1"],
      completedLessonIds: { "mod-1": ["lesson-1"] },
      quizPassedIds: ["mod-1"],
      watchedVideoIds: ["video-1"],
      watchedShortVideoIds: ["short-1"],
      evidenceByModule: {
        "mod-1": {
          urlOrNote: "Evidencia anterior",
          checklistDone: [false],
          submittedAt: "2024-01-01",
        },
      },
      completedAllAt: "2024-01-01",
      streakDays: 2,
    });
    const newer = progress({
      completedModuleIds: ["mod-1", "mod-2"],
      completedLessonIds: { "mod-1": ["lesson-1", "lesson-2"] },
      quizPassedIds: ["mod-1", "mod-2"],
      watchedVideoIds: ["video-1", "video-2"],
      watchedShortVideoIds: ["short-2"],
      evidenceByModule: {
        "mod-1": {
          urlOrNote: "Evidencia nueva",
          checklistDone: [true],
          submittedAt: "2024-02-01",
        },
      },
      streakDays: 4,
    });

    expect(mergePasanteProgress(older, newer)).toEqual(
      progress({
        completedModuleIds: ["mod-1", "mod-2"],
        completedLessonIds: { "mod-1": ["lesson-1", "lesson-2"] },
        quizPassedIds: ["mod-1", "mod-2"],
        watchedVideoIds: ["video-1", "video-2"],
        watchedShortVideoIds: ["short-1", "short-2"],
        evidenceByModule: {
          "mod-1": {
            urlOrNote: "Evidencia nueva",
            checklistDone: [true],
            submittedAt: "2024-02-01",
          },
        },
        completedAllAt: "2024-01-01",
        streakDays: 4,
      }),
    );
  });

  it("inicializa la racha en un día cuando ambas fuentes están vacías", () => {
    expect(mergePasanteProgress(null, undefined)).toEqual(
      progress({ streakDays: 1 }),
    );
  });

  it("conserva la racha mayor cuando la del primer origen es más alta", () => {
    const merged = mergePasanteProgress(
      progress({ streakDays: 6 }),
      progress({ streakDays: 4 }),
    );

    expect(merged.streakDays).toBe(6);
  });

  it("prioriza el segundo origen aunque su evidencia tenga una fecha anterior", () => {
    const newerEvidence = {
      urlOrNote: "Evidencia más reciente",
      checklistDone: [true],
      submittedAt: "2024-02-01",
    };
    const olderEvidence = {
      urlOrNote: "Evidencia anterior",
      checklistDone: [false],
      submittedAt: "2024-01-01",
    };

    const merged = mergePasanteProgress(
      progress({ evidenceByModule: { "mod-1": newerEvidence } }),
      progress({ evidenceByModule: { "mod-1": olderEvidence } }),
    );

    expect(merged.evidenceByModule["mod-1"]).toEqual(olderEvidence);
  });

  it("conserva completedAllAt del primer origen cuando ambos tienen fecha", () => {
    const merged = mergePasanteProgress(
      progress({ completedAllAt: "2024-01-01" }),
      progress({ completedAllAt: "2024-02-01" }),
    );

    expect(merged.completedAllAt).toBe("2024-01-01");
  });
});
