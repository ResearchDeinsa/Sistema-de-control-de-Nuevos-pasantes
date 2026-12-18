import { describe, expect, it } from "vitest";
import {
  getModuleBySlug,
  getNextModule,
  ONBOARDING_MODULES,
} from "@/src/services/onboardingModules";

describe("Módulos de enseñanza", () => {
  it("encuentra un módulo por su slug y devuelve undefined si no existe", () => {
    const firstModule = ONBOARDING_MODULES[0];

    expect(getModuleBySlug(firstModule.slug)).toBe(firstModule);
    expect(getModuleBySlug("modulo-inexistente")).toBeUndefined();
  });

  it("devuelve el módulo siguiente según el orden de enseñanza", () => {
    expect(getNextModule(ONBOARDING_MODULES[0].slug)?.slug).toBe(
      ONBOARDING_MODULES[1].slug,
    );
  });

  it("no devuelve un módulo siguiente para un slug desconocido", () => {
    expect(getNextModule("modulo-inexistente")).toBeUndefined();
  });

  it("no devuelve un módulo siguiente para el de mayor orden", () => {
    const lastModule = ONBOARDING_MODULES.reduce((last, current) =>
      current.order > last.order ? current : last,
    );

    expect(getNextModule(lastModule.slug)).toBeUndefined();
  });

  it("mantiene slugs e identificadores únicos en el catálogo", () => {
    const ids = ONBOARDING_MODULES.map((learningModule) => learningModule.id);
    const slugs = ONBOARDING_MODULES.map((learningModule) => learningModule.slug);

    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("mantiene los módulos en orden ascendente y con valores order únicos", () => {
    const orders = ONBOARDING_MODULES.map((learningModule) => learningModule.order);

    expect(new Set(orders).size).toBe(orders.length);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
  });

  it("incluye preguntas con opciones válidas en los cuestionarios", () => {
    const questionIds: string[] = [];

    for (const learningModule of ONBOARDING_MODULES) {
      const lessonIds = learningModule.lessons.map((lesson) => lesson.id);

      expect(
        learningModule.lessons.length,
        `${learningModule.slug} debe tener lecciones`,
      ).toBeGreaterThan(0);
      expect(
        new Set(lessonIds).size,
        `${learningModule.slug} no debe repetir identificadores de lección`,
      ).toBe(lessonIds.length);
      expect(
        learningModule.quiz.length,
        `${learningModule.slug} debe tener preguntas`,
      ).toBeGreaterThan(0);

      for (const question of learningModule.quiz) {
        questionIds.push(question.id);
        expect(
          question.options.length,
          `${question.id} debe tener opciones`,
        ).toBeGreaterThan(1);
        const normalizedOptions = question.options.map((option) => option.trim());
        expect(
          normalizedOptions.every(Boolean),
          `${question.id} no debe tener opciones vacías`,
        ).toBe(true);
        expect(
          new Set(normalizedOptions).size,
          `${question.id} no debe repetir opciones`,
        ).toBe(normalizedOptions.length);
        expect(
          question.correctIndex,
          `${question.id} no debe tener un índice de respuesta negativo`,
        )
          .toBeGreaterThanOrEqual(0);
        expect(
          question.correctIndex,
          `${question.id} no debe superar la cantidad de opciones`,
        )
          .toBeLessThan(question.options.length);
        expect(
          Number.isInteger(question.correctIndex),
          `${question.id} debe tener un índice de respuesta entero`,
        ).toBe(true);
      }
    }

    expect(new Set(questionIds).size).toBe(questionIds.length);
  });

  it("usa direcciones HTTPS en todos los recursos", () => {
    for (const learningModule of ONBOARDING_MODULES) {
      for (const resource of learningModule.resources) {
        expect(
          resource.url.startsWith("https://"),
          `${learningModule.slug} tiene un recurso que no usa HTTPS: ${resource.url}`,
        ).toBe(true);
      }
    }
  });
});
