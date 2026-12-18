"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  getNextModule,
  ONBOARDING_MODULES,
  type OnboardingModule,
} from "@/src/services/onboardingModules";
import {
  AdminStateService,
  type MergedOnboardingModule,
} from "@/src/services/adminStateService";
import { getBadgeForModule } from "@/src/services/moduleBadges";
import { useDashboard } from "./DashboardProvider";
import { MaterialIcon } from "./MaterialIcon";
import { ModuleBadge } from "./ModuleBadge";
import { celebrate } from "@/src/lib/ui/celebrate";
import { getMentorMessage } from "@/src/services/mentorMessages";
import { MentorMessageModal } from "./MentorMessageModal";

interface ModuleDetailViewProps {
  module: OnboardingModule;
}

export function ModuleDetailView({ module: baseModule }: ModuleDetailViewProps) {
  const { profile, isSuperAdminPreview } = useDashboard();
  const [isPendingDept, setIsPendingDept] = useState<boolean>(false);
  const [liveModule, setLiveModule] = useState<MergedOnboardingModule>(baseModule);

  useEffect(() => {
    const syncModuleState = () => {
      const currentPasante = AdminStateService.getCurrentPasante(profile.email);
      const pending =
        !isSuperAdminPreview &&
        (!currentPasante ||
          currentPasante.status === "pendiente_departamento" ||
          currentPasante.department === "Sin asignar");
      const dept =
        !pending &&
        currentPasante?.department &&
        currentPasante.department !== "Sin asignar"
          ? currentPasante.department
          : "Research and Developer";
      setIsPendingDept(pending);

      const merged = AdminStateService.getMergedOnboardingModules(dept).find(
        (m) => m.id === baseModule.id
      );
      if (merged) {
        setLiveModule(merged);
      }
    };

    syncModuleState();
    return AdminStateService.subscribeLiveState(syncModuleState, 1800);
  }, [baseModule.id, isSuperAdminPreview, profile.email]);

  if (isPendingDept) {
    return (
      <div className="mx-auto max-w-3xl py-8">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-500 hover:text-neutral-900"
        >
          <MaterialIcon name="arrow_back" size={18} />
          Volver al inicio
        </Link>
        <div className="mt-6 rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <MaterialIcon name="lock" size={28} />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-neutral-900">
            Módulo bloqueado hasta asignación de departamento
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-neutral-600">
            Tu cuenta fue registrada correctamente y aparece en vivo en el panel de supervisores. Espera a que el líder de tu departamento te acepte para desbloquear todos los módulos.
          </p>
        </div>
      </div>
    );
  }

  return <ModuleDetailInner module={liveModule} />;
}

function ModuleDetailInner({ module }: { module: MergedOnboardingModule }) {
  const {
    progress,
    activeModule,
    getModuleStatus,
    getModuleProgressPercent,
    toggleLessonComplete,
    toggleVideoWatched,
    toggleShortWatched,
    markQuizPassed,
    completeModule,
  } = useDashboard();

  const status = getModuleStatus(module.id);
  const progressPercent = getModuleProgressPercent(module);
  const nextModule = getNextModule(module.slug);
  const prevModule =
    module.order > 1 ? ONBOARDING_MODULES[module.order - 2] : undefined;

  const badgeData = getBadgeForModule(module.id);

  const completedLessons = progress.completedLessonIds[module.id] ?? [];
  const allLessonsDone = module.lessons.every((lesson) =>
    completedLessons.includes(lesson.id)
  );

  const quizAlreadyPassed =
    module.quiz.length === 0 ||
    progress.quizPassedIds.includes(module.id) ||
    status === "completed";

  const isVideoWatched =
    (progress.watchedVideoIds ?? []).includes(module.id) ||
    status === "completed";

  const isShortWatched =
    (progress.watchedShortVideoIds ?? []).includes(module.id) ||
    status === "completed";

  const [activeLessonIndex, setActiveLessonIndex] = useState<number>(() => {
    const firstPending = module.lessons.findIndex(
      (l) => !completedLessons.includes(l.id)
    );
    return firstPending >= 0 ? firstPending : 0;
  });

  const [activeQuestionIndex, setActiveQuestionIndex] = useState<number>(0);
  const [correctQuestionIds, setCorrectQuestionIds] = useState<string[]>(() =>
    quizAlreadyPassed ? module.quiz.map((q) => q.id) : []
  );
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answerFeedback, setAnswerFeedback] = useState<
    "idle" | "correct" | "wrong"
  >("idle");
  const advanceTimerRef = useRef<number | null>(null);
  const [justCompleted, setJustCompleted] = useState(false);
  const [showMentorMessage, setShowMentorMessage] = useState(false);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
      }
    };
  }, []);

  const safeLessonIndex =
    module.lessons.length > 0
      ? Math.min(activeLessonIndex, module.lessons.length - 1)
      : 0;
  const activeLesson = module.lessons[safeLessonIndex];

  const safeQuestionIndex =
    module.quiz.length > 0
      ? Math.min(activeQuestionIndex, module.quiz.length - 1)
      : 0;
  const activeQuestion = module.quiz[safeQuestionIndex];

  // Requisitos:
  // 1. Mirar completo el video.
  // 2. Mirar todos los materiales / lecciones del Paso 1.
  // 3. Responder todas las preguntas finales (Paso 2) correctamente.
  const canUnlockNext = allLessonsDone && quizAlreadyPassed && isVideoWatched && (!badgeData?.shortVideoId || isShortWatched);

  function handleMarkLessonAndAdvance() {
    if (!activeLesson) return;
    const wasDone = completedLessons.includes(activeLesson.id);
    if (!wasDone) {
      toggleLessonComplete(module.id, activeLesson.id);
    }
    if (safeLessonIndex < module.lessons.length - 1) {
      setActiveLessonIndex(safeLessonIndex + 1);
    }
  }

  function handleSelectQuizOption(optionIdx: number) {
    if (!activeQuestion) return;
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }

    setSelectedOption(optionIdx);
    const isRight = optionIdx === activeQuestion.correctIndex;

    if (!isRight) {
      setAnswerFeedback("wrong");
      return;
    }

    setAnswerFeedback("correct");
    const nextCorrect = correctQuestionIds.includes(activeQuestion.id)
      ? correctQuestionIds
      : [...correctQuestionIds, activeQuestion.id];
    setCorrectQuestionIds(nextCorrect);

    const isAllQuizPassed =
      module.quiz.length > 0 &&
      module.quiz.every((q) => nextCorrect.includes(q.id));
    if (isAllQuizPassed && !quizAlreadyPassed) {
      markQuizPassed(module.id);
      void celebrate("quiz");
    }

    if (safeQuestionIndex < module.quiz.length - 1) {
      advanceTimerRef.current = window.setTimeout(() => {
        setActiveQuestionIndex(safeQuestionIndex + 1);
        setSelectedOption(null);
        setAnswerFeedback("idle");
        advanceTimerRef.current = null;
      }, 900);
    }
  }

  function handleJumpToQuestion(idx: number) {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    setActiveQuestionIndex(idx);
    setSelectedOption(null);
    setAnswerFeedback("idle");
  }

  function handleCompleteModule(e: React.FormEvent) {
    e.preventDefault();
    if (!canUnlockNext) return;
    completeModule(module.id, {
      urlOrNote: `Aprobado con Masterclass en video e Insignia Oficial de ${module.technology}`,
      checklistDone: [true, true, true],
    });
    setJustCompleted(true);
    void celebrate("modulo");
    setShowMentorMessage(true);
  }

  // Guardia de módulo bloqueado (gating progresivo)
  if (status === "locked") {
    return (
      <div className="mx-auto max-w-3xl py-8">
        <Link
          href="/dashboard/modulos"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-500 hover:text-neutral-900"
        >
          <MaterialIcon name="arrow_back" size={18} />
          Volver a los módulos
        </Link>

        <div className="mt-6 rounded-3xl border border-neutral-200 bg-white p-8 md:p-10 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-neutral-200 bg-neutral-50 text-neutral-500">
            <MaterialIcon name="lock" size={32} filled />
          </div>
          <span className="mt-4 inline-block rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-semibold text-neutral-600">
            Módulo {String(module.order).padStart(2, "0")} · Bloqueado
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-neutral-900">
            {module.technology}
          </h1>
          <p className="mt-2 mx-auto max-w-lg text-sm leading-relaxed text-neutral-600">
            Este módulo se desbloqueará automáticamente cuando completes{" "}
            <strong className="text-neutral-900">
              {prevModule ? prevModule.technology : "el módulo anterior"}
            </strong>
            . El programa sigue un avance progresivo para asegurar el dominio de
            cada tecnología.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={`/dashboard/modulos/${activeModule.slug}`}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-orange-600"
            >
              Continuar con {activeModule.shortTitle}
              <MaterialIcon name="arrow_forward" size={18} />
            </Link>
            <Link
              href="/dashboard/modulos"
              className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-5 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
            >
              Ver mapa de módulos
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-10">
      {/* Navegación superior */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard/modulos"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-500 transition-colors hover:text-neutral-900"
        >
          <MaterialIcon name="arrow_back" size={18} />
          Volver al catálogo de módulos
        </Link>

        <div className="flex items-center gap-2">
          {prevModule && (
            <Link
              href={`/dashboard/modulos/${prevModule.slug}`}
              className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-600 hover:bg-neutral-50"
            >
              <MaterialIcon name="arrow_back" size={14} />
              {prevModule.shortTitle}
            </Link>
          )}
          {nextModule && getModuleStatus(nextModule.id) !== "locked" && (
            <Link
              href={`/dashboard/modulos/${nextModule.slug}`}
              className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-600 hover:bg-neutral-50"
            >
              {nextModule.shortTitle}
              <MaterialIcon name="arrow_forward" size={14} />
            </Link>
          )}
        </div>
      </div>

      {/* Banner de Insignia Obtenida */}
      {(status === "completed" || justCompleted) && badgeData && (
        <div className="module-earned-banner relative overflow-hidden rounded-3xl border-2 border-emerald-400 bg-gradient-to-r from-emerald-50 via-white to-orange-50 p-6 md:p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <ModuleBadge moduleId={module.id} isUnlocked={true} size="lg" />
            <div className="text-center sm:text-left flex-1">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-100/70 px-3 py-1 text-xs font-bold text-emerald-800">
                <MaterialIcon name="workspace_premium" size={16} filled />
                ¡Insignia Oficial Obtenida!
              </span>
              <h3 className="mt-2 text-xl font-extrabold text-neutral-900">
                {badgeData.badgeName}
              </h3>
              <p className="mt-1 text-sm text-neutral-600 max-w-xl">
                {badgeData.description} Esta medalla ya se encuentra registrada en tu perfil de pasante y en tu acreditación de R&amp;D.
              </p>
            </div>
            <div className="shrink-0 flex sm:flex-col gap-2">
              <Link
                href="/dashboard/perfil"
                className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-4 py-2 text-xs font-bold text-neutral-700 hover:bg-neutral-50 shadow-sm"
              >
                Ver en mi perfil
                <MaterialIcon name="arrow_forward" size={14} />
              </Link>
              {nextModule && (
                <Link
                  href={`/dashboard/modulos/${nextModule.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600 shadow-sm"
                >
                  Siguiente módulo
                  <MaterialIcon name="arrow_forward" size={14} />
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Hero del Módulo */}
      <header className="rounded-3xl border border-[#EAE5DB] bg-white p-6 md:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <ModuleBadge moduleId={module.id} isUnlocked={status === "completed"} size="md" />

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-[#EAE5DB] bg-[#FAF7F2] px-2.5 py-0.5 text-xs font-semibold text-neutral-600">
                  Módulo {String(module.order).padStart(2, "0")} · {module.category}
                </span>
                <span className="rounded-full border border-[#EAE5DB] bg-[#FAF7F2] px-2.5 py-0.5 text-xs font-semibold text-neutral-600">
                  {module.estimatedTime}
                </span>
              </div>
              <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#121316]">
                {module.technology}
              </h1>
              <p className="mt-1 text-sm text-[#6C707A] max-w-2xl">
                {module.overview}
              </p>
              {module.whyImportant && (
                <div className="mt-3 max-w-2xl rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] px-3.5 py-2.5 text-xs text-neutral-700">
                  <strong className="text-[#121316]">Por qué importa en tu departamento: </strong>
                  {module.whyImportant}
                </div>
              )}
              {module.customDocuments && module.customDocuments.length > 0 && (
                <div className="mt-3 max-w-2xl space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#F05A28]">
                    Documentos requeridos del supervisor ({module.customDocuments.length})
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {module.customDocuments.map((doc) => (
                      <div
                        key={doc.id}
                        className="rounded-xl border border-orange-200/80 bg-orange-50/50 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#121316]">{doc.title}</span>
                          <span className="rounded bg-white px-2 py-0.5 text-[10px] font-bold text-[#F05A28]">
                            {doc.docType}
                          </span>
                        </div>
                        <p className="mt-1 text-neutral-600">
                          <strong>Dónde:</strong> {doc.uploadWhere}
                        </p>
                        <p className="text-neutral-600">
                          <strong>Por qué:</strong> {doc.why}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5 self-start sm:self-auto">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                status === "completed"
                  ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border border-[#F05A28]/30 bg-[#F05A28]/10 text-[#F05A28]"
              }`}
            >
              <MaterialIcon
                name={status === "completed" ? "check_circle" : "hourglass_top"}
                size={14}
                filled
              />
              {status === "completed" ? "Módulo completado" : "En progreso"}
            </span>
            <span className="text-xs font-semibold text-neutral-500">
              {progressPercent}% completado
            </span>
          </div>
        </div>

        {/* Barra de progreso visual */}
        <div className="mt-6">
          <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100">
            <div
              className={`h-full transition-all duration-500 ${
                status === "completed" ? "bg-emerald-500" : "bg-[#F05A28]"
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Objetivos clave */}
        <div className="mt-6 rounded-2xl border border-neutral-100 bg-neutral-50/70 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-neutral-500 mb-2">
            Objetivos de aprendizaje
          </p>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs sm:text-sm text-neutral-700">
            {module.objectives.map((obj, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <MaterialIcon
                  name="check"
                  size={16}
                  className="text-emerald-600 shrink-0 mt-0.5"
                />
                <span>{obj}</span>
              </li>
            ))}
          </ul>
        </div>
      </header>

      {/* PASO 1: Materiales de Aprendizaje y Lecciones (una sola card dinámica) */}
      <section className="rounded-3xl border border-neutral-200 bg-white p-6 md:p-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between pb-5 border-b border-neutral-100">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-orange-600">
              Paso 1 de 3 · Materiales y Lecciones
            </span>
            <h2 className="mt-0.5 text-xl font-bold text-neutral-900">
              Guía técnica y conceptos fundamentales
            </h2>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              allLessonsDone
                ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border border-neutral-200 bg-neutral-50 text-neutral-600"
            }`}
          >
            {allLessonsDone && (
              <MaterialIcon name="check_circle" size={14} filled />
            )}
            {completedLessons.length} de {module.lessons.length} lecciones vistas
          </span>
        </div>

        {/* Selector de pasos dentro de la misma card */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {module.lessons.map((lesson, idx) => {
            const done = completedLessons.includes(lesson.id);
            const isCurrent = idx === safeLessonIndex;
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => setActiveLessonIndex(idx)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  isCurrent
                    ? "border-[#121316] bg-[#121316] text-white shadow-xs"
                    : done
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:border-emerald-300"
                    : "border-neutral-200 bg-[#FAF7F2] text-neutral-600 hover:border-[#F05A28]"
                }`}
              >
                {done ? (
                  <MaterialIcon name="check_circle" size={14} filled />
                ) : (
                  <span>{idx + 1}.</span>
                )}
                <span className="max-w-[160px] truncate">{lesson.title}</span>
              </button>
            );
          })}
        </div>

        {activeLesson && (
          <article
            key={activeLesson.id}
            className={`mt-5 rounded-2xl border p-5 sm:p-6 transition-all ${
              completedLessons.includes(activeLesson.id)
                ? "border-emerald-200 bg-emerald-50/20"
                : "border-neutral-200 bg-white"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F05A28]/10 text-xs font-black text-[#F05A28]">
                  {safeLessonIndex + 1}/{module.lessons.length}
                </span>
                <div>
                  <h3 className="text-base sm:text-lg font-extrabold text-neutral-900">
                    {activeLesson.title}
                  </h3>
                  {activeLesson.duration && (
                    <span className="text-[11px] font-semibold text-neutral-400">
                      Lectura estimada: {activeLesson.duration}
                    </span>
                  )}
                </div>
              </div>

              {completedLessons.includes(activeLesson.id) && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                  <MaterialIcon name="check_circle" size={14} filled />
                  Vista
                </span>
              )}
            </div>

            <p className="mt-4 text-sm leading-relaxed text-neutral-700">
              {activeLesson.summary}
            </p>

            <ul className="mt-4 space-y-2 rounded-xl border border-neutral-100 bg-neutral-50/70 p-4">
              {activeLesson.keyPoints.map((point, pIdx) => (
                <li
                  key={pIdx}
                  className="flex items-start gap-2 text-sm text-neutral-700"
                >
                  <MaterialIcon
                    name="arrow_right"
                    size={18}
                    className="text-orange-500 shrink-0 mt-0.5"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            {activeLesson.codeSnippet && (
              <div className="mt-4 overflow-hidden rounded-xl border border-neutral-200 bg-white">
                <div className="flex items-center justify-between border-b border-neutral-200 bg-neutral-50 px-4 py-2 text-xs font-semibold text-neutral-600">
                  <span className="flex items-center gap-1.5">
                    <MaterialIcon
                      name="code"
                      size={16}
                      className="text-orange-500"
                    />
                    {activeLesson.codeTitle ?? "Ejemplo técnico"}
                  </span>
                  {activeLesson.codeLanguage && (
                    <span className="font-mono uppercase text-[11px] text-neutral-400">
                      {activeLesson.codeLanguage}
                    </span>
                  )}
                </div>
                <pre className="overflow-x-auto p-4 text-xs sm:text-sm leading-relaxed font-mono text-neutral-800 bg-white">
                  <code>{activeLesson.codeSnippet}</code>
                </pre>
              </div>
            )}

            {/* Barra de navegación en la misma card */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safeLessonIndex === 0}
                  onClick={() =>
                    setActiveLessonIndex(Math.max(0, safeLessonIndex - 1))
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-xs font-bold text-neutral-700 hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <MaterialIcon name="arrow_back" size={14} />
                  Anterior
                </button>
                <button
                  type="button"
                  disabled={safeLessonIndex >= module.lessons.length - 1}
                  onClick={() =>
                    setActiveLessonIndex(
                      Math.min(module.lessons.length - 1, safeLessonIndex + 1)
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-xs font-bold text-neutral-700 hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  Siguiente
                  <MaterialIcon name="arrow_forward" size={14} />
                </button>
              </div>

              <div className="flex items-center gap-2">
                {completedLessons.includes(activeLesson.id) ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        toggleLessonComplete(module.id, activeLesson.id)
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                    >
                      <MaterialIcon name="check_circle" size={15} filled />
                      Lección completada
                    </button>
                    {safeLessonIndex < module.lessons.length - 1 && (
                      <button
                        type="button"
                        onClick={() => setActiveLessonIndex(safeLessonIndex + 1)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#F05A28] px-4 py-2 text-xs font-bold text-white hover:bg-[#E04D1B] cursor-pointer"
                      >
                        Ir a la siguiente
                        <MaterialIcon name="arrow_forward" size={15} />
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={handleMarkLessonAndAdvance}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#F05A28] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#E04D1B] transition-colors cursor-pointer"
                  >
                    <MaterialIcon name="visibility" size={16} />
                    {safeLessonIndex < module.lessons.length - 1
                      ? "Marcar como vista y continuar"
                      : "Marcar última lección como vista"}
                  </button>
                )}
              </div>
            </div>
          </article>
        )}
      </section>

      {/* PASO 2: Evaluación rápida (una pregunta a la vez con retroalimentación inmediata) */}
      <section className="rounded-3xl border border-neutral-200 bg-white p-6 md:p-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between pb-5 border-b border-neutral-100">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-orange-600">
              Paso 2 de 3 · Verificación de aprendizaje
            </span>
            <h2 className="mt-0.5 text-xl font-bold text-neutral-900">
              Evaluación rápida de {module.shortTitle}
            </h2>
          </div>

          {quizAlreadyPassed ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <MaterialIcon name="check_circle" size={15} filled />
              {module.quiz.length === 0
                ? "Evaluación omitida por el supervisor"
                : `Evaluación aprobada (${module.quiz.length}/${module.quiz.length})`}
            </span>
          ) : (
            <span className="text-xs font-semibold text-neutral-500">
              {correctQuestionIds.length} de {module.quiz.length} respondidas correctamente
            </span>
          )}
        </div>

        {module.quiz.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 text-sm text-emerald-900">
            <p className="font-bold">Este módulo no tiene preguntas de quiz activas.</p>
            <p className="mt-1 text-xs text-emerald-800">
              Tu supervisor eliminó o dejó sin preguntas esta evaluación. Este paso cuenta como completado automáticamente para todos los pasantes de tu departamento.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {/* Barra de preguntas */}
            <div className="flex flex-wrap items-center gap-2">
              {module.quiz.map((q, qIdx) => {
                const isSolved =
                  quizAlreadyPassed || correctQuestionIds.includes(q.id);
                const isCurrent = qIdx === safeQuestionIndex;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => handleJumpToQuestion(qIdx)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                      isCurrent
                        ? "border-[#121316] bg-[#121316] text-white"
                        : isSolved
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-neutral-200 bg-[#FAF7F2] text-neutral-600 hover:border-[#F05A28]"
                    }`}
                  >
                    {isSolved && (
                      <MaterialIcon name="check_circle" size={14} filled />
                    )}
                    <span>Pregunta {qIdx + 1}</span>
                  </button>
                );
              })}
            </div>

            {activeQuestion && (
              <div
                key={activeQuestion.id}
                className="rounded-2xl border border-neutral-200 bg-[#FAF7F2]/40 p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#F05A28]">
                    Pregunta {safeQuestionIndex + 1} de {module.quiz.length}
                  </span>
                  {(quizAlreadyPassed ||
                    correctQuestionIds.includes(activeQuestion.id)) && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      <MaterialIcon name="check_circle" size={13} filled />
                      Correcta
                    </span>
                  )}
                </div>

                <p className="text-base font-extrabold text-neutral-900">
                  {safeQuestionIndex + 1}. {activeQuestion.question}
                </p>

                <div className="space-y-2.5">
                  {activeQuestion.options.map((option, oIdx) => {
                    const isPicked = selectedOption === oIdx;
                    const isSolvedAlready =
                      quizAlreadyPassed && oIdx === activeQuestion.correctIndex;
                    let optionStyle =
                      "border-neutral-200 bg-white text-neutral-700 hover:border-[#F05A28]";

                    if (isPicked && answerFeedback === "correct") {
                      optionStyle =
                        "border-emerald-400 bg-emerald-50 text-emerald-950 font-semibold";
                    } else if (isPicked && answerFeedback === "wrong") {
                      optionStyle =
                        "border-red-400 bg-red-50 text-red-900 font-semibold";
                    } else if (isSolvedAlready && selectedOption === null) {
                      optionStyle =
                        "border-emerald-300 bg-emerald-50/70 text-emerald-900 font-semibold";
                    }

                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() => handleSelectQuizOption(oIdx)}
                        className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors cursor-pointer ${optionStyle}`}
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current text-xs font-bold">
                          {String.fromCharCode(65 + oIdx)}
                        </span>
                        <span className="flex-1">{option}</span>
                      </button>
                    );
                  })}
                </div>

                {answerFeedback === "wrong" && (
                  <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-bold text-red-700">
                    <MaterialIcon name="error" size={17} filled />
                    <span>Está mal, vuelve a intentarlo.</span>
                  </div>
                )}

                {answerFeedback === "correct" && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
                    <div className="flex items-start gap-2">
                      <MaterialIcon
                        name="check_circle"
                        size={17}
                        filled
                        className="text-emerald-600 shrink-0 mt-0.5"
                      />
                      <div>
                        <p className="font-extrabold">¡Está bien! Respuesta correcta.</p>
                        <p className="mt-0.5 text-emerald-800">
                          {activeQuestion.explanation}
                        </p>
                      </div>
                    </div>

                    {safeQuestionIndex < module.quiz.length - 1 && (
                      <button
                        type="button"
                        onClick={() => handleJumpToQuestion(safeQuestionIndex + 1)}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        Siguiente pregunta
                        <MaterialIcon name="arrow_forward" size={14} />
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* PASO 3: Masterclass en Video de YouTube + Espacio para Short/TikTok vertical */}
      <section className="rounded-3xl border border-[#EAE5DB] bg-white p-6 md:p-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between pb-5 border-b border-[#EAE5DB]">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#F05A28]">
              Paso 3 de 3 · Masterclass en Video &amp; Acreditación
            </span>
            <h2 className="mt-0.5 text-xl font-bold text-[#121316]">
              Video tutorial formativo de {module.technology}
            </h2>
          </div>

          {isVideoWatched && isShortWatched && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <MaterialIcon name="check_circle" size={15} filled />
              Video completado al 100%
            </span>
          )}
        </div>

        <p className="mt-4 text-sm leading-relaxed text-neutral-600">
          Para acreditar este módulo y conseguir tu{" "}
          <strong className="text-neutral-900">Insignia Oficial de {module.technology}</strong>
          , reproduce la masterclass completa a continuación. Los líderes del departamento de R&amp;D han seleccionado este video con los fundamentos indispensables.
        </p>

        {/* Contenedor Video principal (16:9) + Espacio vertical Short / TikTok (9:16) al lado */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Reproductor de Video de YouTube (8 cols) */}
          <div className="lg:col-span-8 flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-900 shadow-md">
            {/* Barra superior de información del video */}
            <div className="flex items-center justify-between border-b border-neutral-800 bg-neutral-950 px-4 py-2.5 text-xs text-neutral-300">
              <span className="flex items-center gap-2 font-medium">
                <span className="flex h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                {module.videoTitle || badgeData?.videoTitle || `Masterclass oficial: ${module.technology}`}
              </span>
              <span className="font-mono text-neutral-400">
                {badgeData?.videoDuration ?? "30 min"}
              </span>
            </div>

            {/* Iframe 16:9 responsive */}
            <div className="relative w-full aspect-video">
              <iframe
                src={module.videoUrl || badgeData?.youtubeUrl || "https://www.youtube.com/embed/RGOj5yH7evk"}
                title={`Video de formación ${module.technology}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="absolute inset-0 h-full w-full border-0"
              />
            </div>

            {/* Barra inferior de confirmación de visualización */}
            <div className="mt-auto flex flex-wrap items-center justify-between gap-3 bg-neutral-950 p-4 text-xs text-neutral-400">
              <div className="flex items-center gap-2">
                <MaterialIcon name="play_circle" size={18} className="text-red-500" />
                <span>Instrucción R&amp;D: Mira el video atentamente antes de finalizar el módulo.</span>
              </div>

              <button
                type="button"
                onClick={() => toggleVideoWatched(module.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
                  isVideoWatched
                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                    : "bg-white/10 text-white hover:bg-white/20 border border-white/20"
                }`}
              >
                <MaterialIcon
                  name={isVideoWatched ? "check_circle" : "visibility"}
                  size={16}
                  filled={isVideoWatched}
                />
                {isVideoWatched ? "¡Video visto al 100%!" : "Marcar video como visto"}
              </button>
            </div>
          </div>

          {/* Espacio reservado al lado para YouTube Shorts / TikTok (9:16) */}
          <div className="lg:col-span-4 rounded-2xl border border-neutral-800 bg-neutral-950 p-4 text-white shadow-md flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-neutral-200">
                <MaterialIcon
                  name="smart_display"
                  size={16}
                  className="text-[#F05A28]"
                />
                Shorts / TikTok
              </span>
              <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[10px] font-bold text-neutral-300">
                9:16
              </span>
            </div>
          {badgeData?.shortVideoId ? (
            <div className="space-y-3">
              <div className="relative mx-auto w-full max-w-[600px] aspect-[9/16] overflow-hidden rounded-2xl bg-black">
                <iframe
                  src={`https://www.youtube.com/embed/${badgeData.shortVideoId}`}
                  title={badgeData.shortVideoTitle || `Short de ${module.technology}`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="absolute inset-0 h-full w-full border-0"
                />
              </div>

              <button
                type="button"
                onClick={() => toggleShortWatched(module.id)}
                className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
                  isShortWatched
                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                    : "bg-white/10 text-white hover:bg-white/20 border border-white/20"
                }`}
              >
                <MaterialIcon
                  name={isShortWatched ? "check_circle" : "visibility"}
                  size={16}
                  filled={isShortWatched}
                />
                {isShortWatched ? "¡Short visto al 100%!" : "Marcar Short como visto"}
              </button>
            </div>
          ) : (
            <div className="mx-auto w-full max-w-[215px] aspect-[9/16] rounded-2xl border-2 border-dashed border-white/20 bg-white/[0.03] flex flex-col items-center justify-center p-4 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F05A28]/15 text-[#F05A28]">
                <MaterialIcon name="play_circle" size={24} />
              </div>
              <p className="mt-3 text-xs font-bold text-neutral-200">
                Espacio para video vertical
              </p>
              <p className="mt-1 text-[11px] text-neutral-400">
                YouTube Shorts / TikTok · {module.shortTitle}
                <p className=""></p>
              </p>
            </div>
          )}
          </div>
        </div>
        {/* Tarjeta de Insignia a Desbloquear */}
        {badgeData && (
          <div className="mt-6 rounded-2xl border border-neutral-200 bg-neutral-50/70 p-5 flex flex-col sm:flex-row items-center gap-5">
            <ModuleBadge moduleId={module.id} isUnlocked={status === "completed"} size="md" />
            <div className="flex-1 text-center sm:text-left">
              <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                Insignia oficial a acreditar
              </span>
              <h4 className="text-base font-extrabold text-neutral-900">
                {badgeData.badgeName}
              </h4>
              <p className="text-xs text-neutral-600 mt-0.5">
                Al completar este módulo se otorgará esta insignia con el logo oficial de {module.technology} para tu expediente técnico de pasante.
              </p>
            </div>
            {status === "completed" && (
              <span className="rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
                Desbloqueada
              </span>
            )}
          </div>
        )}

        {/* Reto práctico a seguir del módulo */}
        <div className="mt-6 rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2] p-5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#F05A28]">
            Reto práctico a seguir
          </span>
          <h3 className="mt-1 text-base font-bold text-[#121316]">
            {module.practiceTitle}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-neutral-600">
            {module.practiceDescription}
          </p>
          {module.practiceChecklist && module.practiceChecklist.length > 0 && (
            <ul className="mt-3 space-y-1 text-xs text-neutral-700 list-disc pl-4">
              {module.practiceChecklist.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          )}
        </div>

        {/* Formulario de Aprobación Final */}
        <form onSubmit={handleCompleteModule} className="mt-6 space-y-5">
          {/* Requisitos pendientes para desbloquear */}
          {!canUnlockNext && status !== "completed" && (
            <div className="rounded-xl border border-[#F05A28]/30 bg-[#F05A28]/10 p-4 text-xs text-neutral-700">
              <p className="font-bold text-[#F05A28] mb-1.5">
                Para completar el módulo y recibir tu Insignia debes cumplir:
              </p>
              <ul className="space-y-1 list-disc pl-4 font-medium text-neutral-700">
                {!allLessonsDone ? (
                  <li>Marcar todas las lecciones del Paso 1 como vistas ({completedLessons.length}/{module.lessons.length}).</li>
                ) : (
                  <li style={{color: "darkgreen"}}>Marcar todas las lecciones del Paso 1 como vistas ({completedLessons.length}/{module.lessons.length}).</li>
                )}
                {!isVideoWatched ? (
                  <li>Ver y marcar el video de YouTube del Paso 3 como completado.</li>
                ) : (
                  <li style={{color: "darkgreen"}}>Ver y marcar el video de YouTube del Paso 3 como completado.</li>
                )}
                {badgeData?.shortVideoId &&
                (isShortWatched ? (
                  <li style={{ color: "darkgreen" }}>Ver y marcar el Short del Paso 3 como completado.</li>
                ) : (
                  <li>Ver y marcar el Short del Paso 3 como completado.</li>
                ))}
                {!quizAlreadyPassed && module.quiz.length > 0 ? (
                  <li>
                    Aprobar la evaluación rápida del Paso 2 ({module.quiz.length}/{module.quiz.length} respuestas correctas).
                  </li>
                ) : (
                  <li style={{color: "darkgreen"}}>
                    Aprobar la evaluación rápida del Paso 2 ({module.quiz.length}/{module.quiz.length} respuestas correctas).
                  </li>
                )}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="submit"
              disabled={!canUnlockNext}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F05A28] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#E04D1B] disabled:bg-neutral-200 disabled:text-neutral-500 disabled:cursor-not-allowed cursor-pointer shadow-sm"
            >
              <MaterialIcon
                name={nextModule ? "workspace_premium" : "emoji_events"}
                size={18}
              />
              {status === "completed"
                ? "Módulo completado e Insignia activa"
                : nextModule
                  ? `Completar módulo y obtener Insignia de ${module.technology}`
                  : "Completar último módulo y emitir Certificado Final"}
            </button>

            {status === "completed" && nextModule && (
              <Link
                href={`/dashboard/modulos/${nextModule.slug}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm font-semibold text-neutral-800 hover:border-orange-300 hover:text-orange-700"
              >
                Ir a {nextModule.shortTitle}
                <MaterialIcon name="arrow_forward" size={18} />
              </Link>
            )}
          </div>
        </form>
      </section>

      <MentorMessageModal
        open={showMentorMessage}
        moduleTitle={module.technology}
        message={getMentorMessage(module.slug)}
        onClose={() => setShowMentorMessage(false)}
      />
    </div>
  );
}
