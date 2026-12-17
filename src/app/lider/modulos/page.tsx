"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import { useLiderSession } from "@/src/components/lider/LiderShell";
import { PlatformFeedbackResponsesTab } from "@/src/components/shared/PlatformFeedbackResponsesTab";
import {
  AdminStateService,
  type MergedOnboardingModule,
} from "@/src/services/adminStateService";
import type { ModuleDocument, ModuleOverrideData } from "@/src/services/adminTypes";
import type { ModuleLesson, ModuleQuizQuestion } from "@/src/services/onboardingModules";

type EditorTab = "general" | "documentos" | "lecciones" | "quiz" | "reto";
type SectionTab = "modulos" | "feedback";

function LiderModulosContent() {
  const searchParams = useSearchParams();
  const initialSection: SectionTab =
    searchParams.get("tab") === "feedback" ? "feedback" : "modulos";
  const [sectionTab, setSectionTab] = useState<SectionTab>(initialSection);
  const [feedbackCount, setFeedbackCount] = useState(0);
  const [newFeedbackCount, setNewFeedbackCount] = useState(0);
  const { leaderDept, isAllDepartments, leaderRecord, sessionRole } =
    useLiderSession();
  const moduleScopeDept = isAllDepartments ? "Todos" : leaderDept;
  const initialMods = AdminStateService.getMergedOnboardingModules(
    isAllDepartments ? undefined : leaderDept
  );
  const initialFirst = initialMods[0];

  const [modules, setModules] = useState<MergedOnboardingModule[]>(initialMods);
  const [selectedId, setSelectedId] = useState<string>(initialFirst?.id || "mod-1-github");
  const [activeTab, setActiveTab] = useState<EditorTab>("general");
  const [toast, setToast] = useState<string | null>(null);

  const [technology, setTechnology] = useState(initialFirst?.technology || "");
  const [shortTitle, setShortTitle] = useState(initialFirst?.shortTitle || "");
  const [overview, setOverview] = useState(initialFirst?.overview || "");
  const [whyImportant, setWhyImportant] = useState(
    initialFirst?.whyImportant ||
      `Domina ${initialFirst?.technology || "esta tecnología"} para integrarte al flujo real de producción en Research and Developer.`,
  );
  const [videoUrl, setVideoUrl] = useState(initialFirst?.videoUrl || "");
  const [videoTitle, setVideoTitle] = useState(
    initialFirst?.videoTitle || initialFirst?.practiceTitle || "",
  );
  const [practiceTitle, setPracticeTitle] = useState(initialFirst?.practiceTitle || "");
  const [practiceDescription, setPracticeDescription] = useState(
    initialFirst?.practiceDescription || "",
  );
  const [practiceChecklistText, setPracticeChecklistText] = useState(
    (initialFirst?.practiceChecklist || []).join("\n"),
  );
  const [lessons, setLessons] = useState<ModuleLesson[]>(
    () => initialFirst?.lessons.map((l) => ({ ...l, keyPoints: [...l.keyPoints] })) || [],
  );
  const [quiz, setQuiz] = useState<ModuleQuizQuestion[]>(
    () => initialFirst?.quiz.map((q) => ({ ...q, options: [...q.options] })) || [],
  );
  const [customDocuments, setCustomDocuments] = useState<ModuleDocument[]>(
    () => (initialFirst?.customDocuments || []).map((d) => ({ ...d })),
  );

  const [newDocTitle, setNewDocTitle] = useState("");
  const [newDocType, setNewDocType] = useState<ModuleDocument["docType"]>("PDF / Guía");
  const [newDocWhere, setNewDocWhere] = useState("");
  const [newDocWhy, setNewDocWhy] = useState("");
  const [newDocFileName, setNewDocFileName] = useState("");
  const [newDocRequired, setNewDocRequired] = useState(true);

  const loadModuleIntoForm = (mod: MergedOnboardingModule) => {
    setTechnology(mod.technology);
    setShortTitle(mod.shortTitle);
    setOverview(mod.overview);
    setWhyImportant(
      mod.whyImportant ||
        `Domina ${mod.technology} para integrarte al flujo real de producción en ${leaderDept}.`,
    );
    setVideoUrl(mod.videoUrl || "");
    setVideoTitle(mod.videoTitle || mod.practiceTitle);
    setPracticeTitle(mod.practiceTitle);
    setPracticeDescription(mod.practiceDescription);
    setPracticeChecklistText((mod.practiceChecklist || []).join("\n"));
    setLessons(mod.lessons.map((l) => ({ ...l, keyPoints: [...l.keyPoints] })));
    setQuiz(mod.quiz.map((q) => ({ ...q, options: [...q.options] })));
    setCustomDocuments((mod.customDocuments || []).map((d) => ({ ...d })));
  };

  useEffect(() => {
    const refresh = () => {
      setModules(
        AdminStateService.getMergedOnboardingModules(
          isAllDepartments ? undefined : leaderDept
        )
      );
      const list = AdminStateService.getPlatformFeedbacks();
      setFeedbackCount(list.length);
      setNewFeedbackCount(list.filter((f) => f.status === "nuevo").length);
    };
    const t = window.setTimeout(refresh, 0);
    const unsub = AdminStateService.subscribeLiveState(refresh, 2500);
    return () => {
      window.clearTimeout(t);
      unsub();
    };
  }, [isAllDepartments, leaderDept]);

  const selectedModule = useMemo(
    () => modules.find((m) => m.id === selectedId) ?? modules[0],
    [modules, selectedId],
  );

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const persistCurrentModule = (
    overrideFields?: Partial<ModuleOverrideData>,
    customMsg?: string,
  ) => {
    if (!selectedModule) return;

    const payload: ModuleOverrideData = {
      moduleId: selectedModule.id,
      department: moduleScopeDept,
      technology: overrideFields?.technology ?? (technology.trim() || selectedModule.technology),
      shortTitle: overrideFields?.shortTitle ?? (shortTitle.trim() || selectedModule.shortTitle),
      whatInternLearns:
        overrideFields?.whatInternLearns ?? (overview.trim() || selectedModule.overview),
      overview: overrideFields?.overview ?? (overview.trim() || selectedModule.overview),
      whyImportant: overrideFields?.whyImportant ?? whyImportant.trim(),
      videoUrl: overrideFields?.videoUrl ?? videoUrl.trim(),
      videoTitle: overrideFields?.videoTitle ?? videoTitle.trim(),
      practiceTitle:
        overrideFields?.practiceTitle ?? (practiceTitle.trim() || selectedModule.practiceTitle),
      practiceDescription:
        overrideFields?.practiceDescription ??
        (practiceDescription.trim() || selectedModule.practiceDescription),
      practiceChecklist:
        overrideFields?.practiceChecklist ??
        practiceChecklistText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
      lessons: overrideFields?.lessons ?? lessons,
      quiz: overrideFields?.quiz ?? quiz,
      customDocuments: overrideFields?.customDocuments ?? customDocuments,
    };

    AdminStateService.saveModuleOverride(payload);
    setModules(AdminStateService.getMergedOnboardingModules(leaderDept));
    showToast(
      customMsg ||
        `Cambios guardados en vivo en "${payload.shortTitle}" para todos los pasantes de ${leaderDept}.`,
    );
  };

  const handleAddDocument = () => {
    if (!newDocTitle.trim() || !newDocWhere.trim() || !newDocWhy.trim()) return;
    const nextDocs: ModuleDocument[] = [
      ...customDocuments,
      {
        id: `doc-${Date.now()}`,
        title: newDocTitle.trim(),
        docType: newDocType,
        uploadWhere: newDocWhere.trim(),
        why: newDocWhy.trim(),
        fileName: newDocFileName.trim() || undefined,
        required: newDocRequired,
      },
    ];
    setCustomDocuments(nextDocs);
    setNewDocTitle("");
    setNewDocWhere("");
    setNewDocWhy("");
    setNewDocFileName("");
    persistCurrentModule(
      { customDocuments: nextDocs },
      `Documento agregado y sincronizado para todos tus pasantes.`,
    );
  };

  const handleRemoveDocument = (docId: string) => {
    const nextDocs = customDocuments.filter((d) => d.id !== docId);
    setCustomDocuments(nextDocs);
    persistCurrentModule(
      { customDocuments: nextDocs },
      "Documento eliminado para todos los pasantes del departamento.",
    );
  };

  const handleAddLesson = () => {
    const nextLesson: ModuleLesson = {
      id: `lesson-${Date.now()}`,
      title: `Nueva lección ${lessons.length + 1}`,
      duration: "10 min",
      summary: "Explica aquí el objetivo de la lección.",
      keyPoints: [
        "Primer punto clave de aprendizaje.",
        "Segundo punto práctico para el pasante.",
      ],
    };
    setLessons([...lessons, nextLesson]);
  };

  const handleUpdateLesson = (idx: number, patch: Partial<ModuleLesson>) => {
    setLessons((prev) => prev.map((l, i) => (i === idx ? { ...l, ...patch } : l)));
  };

  const handleRemoveLesson = (idx: number) => {
    const nextLessons = lessons.filter((_, i) => i !== idx);
    setLessons(nextLessons);
    persistCurrentModule(
      { lessons: nextLessons },
      "Lección eliminada y actualizada en vivo para todos tus pasantes.",
    );
  };

  const handleAddQuizQuestion = () => {
    const nextQ: ModuleQuizQuestion = {
      id: `q-${Date.now()}`,
      question: "¿Cuál es la buena práctica principal de este módulo?",
      options: ["Opción A (correcta)", "Opción B", "Opción C", "Opción D"],
      correctIndex: 0,
      explanation: "Explica brevemente por qué esta respuesta es la correcta.",
    };
    setQuiz((prev) => [...prev, nextQ]);
  };

  const handleUpdateQuizQuestion = (idx: number, patch: Partial<ModuleQuizQuestion>) => {
    setQuiz((prev) => prev.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
  };

  const handleUpdateQuizOption = (qIdx: number, optIdx: number, value: string) => {
    setQuiz((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const nextOpts = [...q.options];
        nextOpts[optIdx] = value;
        return { ...q, options: nextOpts };
      }),
    );
  };

  const handleDeleteQuizQuestion = (qIdx: number) => {
    const nextQuiz = quiz.filter((_, i) => i !== qIdx);
    setQuiz(nextQuiz);
    persistCurrentModule(
      { quiz: nextQuiz },
      `Pregunta eliminada del quiz. Todos los pasantes de ${leaderDept} ahora ven ${nextQuiz.length} pregunta(s).`,
    );
  };

  const handleClearAllQuiz = () => {
    setQuiz([]);
    persistCurrentModule(
      { quiz: [] },
      `Quiz eliminado por completo para todos los pasantes de ${leaderDept}.`,
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E5DDD5] pb-5 md:flex-row md:items-end">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#FF5400]">
            Exclusivo Research &amp; Development · {leaderDept}
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#111827]">
            Módulos y Respuestas de Feedback
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Administra los 8 módulos técnicos y revisa en tiempo real los reportes de errores o mejoras de la plataforma.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSectionTab("modulos")}
            className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold transition cursor-pointer ${
              sectionTab === "modulos"
                ? "bg-[#111827] text-white shadow-sm"
                : "border border-[#E5DDD5] bg-white text-[#111827] hover:border-[#FF5400]"
            }`}
          >
            <MaterialIcon name="menu_book" size={16} />
            <span>Módulos</span>
          </button>
          <button
            type="button"
            onClick={() => setSectionTab("feedback")}
            className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold transition cursor-pointer ${
              sectionTab === "feedback"
                ? "bg-[#111827] text-white shadow-sm"
                : "border border-[#E5DDD5] bg-white text-[#111827] hover:border-[#FF5400]"
            }`}
          >
            <MaterialIcon name="forum" size={16} />
            <span>Respuestas Feedback</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                newFeedbackCount > 0
                  ? "bg-[#FF5400] text-white"
                  : sectionTab === "feedback"
                  ? "bg-white/20 text-white"
                  : "bg-[#FAF8F5] text-[#111827]"
              }`}
            >
              {newFeedbackCount > 0
                ? `${newFeedbackCount} nuevo(s)`
                : feedbackCount}
            </span>
          </button>
        </div>
      </div>

      {sectionTab === "feedback" ? (
        <PlatformFeedbackResponsesTab
          reviewerName={
            sessionRole === "superadmin"
              ? "Super Admin"
              : leaderRecord?.name || "Líder R&D"
          }
        />
      ) : (
        <>

      {toast && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-[#10B981]/30 bg-[#ECFDF5] px-4 py-3 text-sm font-semibold text-[#065F46] shadow-sm">
          <MaterialIcon name="check_circle" size={18} className="shrink-0 text-[#10B981]" />
          {toast}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="space-y-2.5 lg:col-span-4">
          <div className="rounded-3xl border border-[#E5DDD5] bg-white p-4 shadow-sm">
            <p className="mb-3 px-2 text-xs font-bold uppercase tracking-wider text-[#6B7280]">
              8 Módulos del Programa (Selecciona para editar)
            </p>
            <div className="space-y-2">
              {modules.map((mod) => {
                const active = mod.id === selectedModule?.id;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(mod.id);
                      loadModuleIntoForm(mod);
                    }}
                    className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition cursor-pointer ${
                      active
                        ? "border-[#FF5400] bg-[#FFF4EE] shadow-sm"
                        : "border-[#E5DDD5] bg-[#FAF8F5] hover:bg-white"
                    }`}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-xs">
                      <MaterialIcon name={mod.icon} size={20} className="text-[#FF5400]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF5400]">
                          Módulo {String(mod.order).padStart(2, "0")}
                        </span>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#6B7280]">
                          {mod.quiz.length} quiz
                        </span>
                      </div>
                      <p className="truncate text-sm font-bold text-[#111827]">{mod.shortTitle}</p>
                      <p className="truncate text-[11px] text-[#6B7280]">
                        {mod.lessons.length} lecciones · {(mod.customDocuments || []).length} docs
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {selectedModule && (
          <section className="space-y-5 lg:col-span-8">
            <div className="rounded-3xl border border-[#E5DDD5] bg-white p-6 shadow-sm">
              <div className="flex flex-col justify-between gap-4 border-b border-[#E5DDD5] pb-5 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#E5DDD5] bg-[#FAF8F5]">
                    <MaterialIcon
                      name={selectedModule.icon}
                      size={24}
                      className="text-[#FF5400]"
                    />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-widest text-[#FF5400]">
                      Módulo {String(selectedModule.order).padStart(2, "0")} · /{selectedModule.slug}
                    </p>
                    <h2 className="text-xl font-extrabold text-[#111827]">{shortTitle}</h2>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/dashboard/modulos/${selectedModule.slug}`}
                    target="_blank"
                    className="rounded-full border border-[#E5DDD5] bg-[#FAF8F5] px-3.5 py-2 text-xs font-bold text-[#111827] hover:bg-white"
                  >
                    Ver vista pasante ↗
                  </Link>
                  <button
                    type="button"
                    onClick={() => persistCurrentModule()}
                    className="inline-flex items-center gap-2 rounded-full bg-[#FF5400] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#e64a00] cursor-pointer"
                  >
                    <MaterialIcon name="save" size={16} />
                    Guardar cambios en vivo
                  </button>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {[
                  { id: "general" as const, label: "Descripción y Video", icon: "info" },
                  { id: "quiz" as const, label: `Quiz (${quiz.length})`, icon: "quiz" },
                  { id: "documentos" as const, label: `Documentos (${customDocuments.length})`, icon: "description" },
                  { id: "lecciones" as const, label: `Lecciones (${lessons.length})`, icon: "menu_book" },
                  { id: "reto" as const, label: "Reto a seguir", icon: "flag" },
                ].map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
                        active
                          ? "bg-[#111827] text-white"
                          : "border border-[#E5DDD5] bg-[#FAF8F5] text-[#4B5563] hover:bg-white"
                      }`}
                    >
                      <MaterialIcon name={tab.icon} size={15} />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {activeTab === "general" && (
                <div className="mt-6 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-bold text-[#4B5563]">Tecnología</label>
                      <input
                        value={technology}
                        onChange={(e) => setTechnology(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#E5DDD5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm font-medium outline-none focus:border-[#FF5400]"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#4B5563]">Título corto del módulo</label>
                      <input
                        value={shortTitle}
                        onChange={(e) => setShortTitle(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#E5DDD5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm font-medium outline-none focus:border-[#FF5400]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-[#4B5563]">
                      Descripción del módulo (¿Qué aprenderá el pasante?)
                    </label>
                    <textarea
                      rows={3}
                      value={overview}
                      onChange={(e) => setOverview(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#E5DDD5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#FF5400]"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-[#4B5563]">
                      ¿Por qué es importante en {leaderDept}?
                    </label>
                    <textarea
                      rows={2}
                      value={whyImportant}
                      onChange={(e) => setWhyImportant(e.target.value)}
                      placeholder="Explica por qué el pasante necesita dominar esta herramienta en tu departamento..."
                      className="mt-1 w-full rounded-xl border border-[#E5DDD5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#FF5400]"
                    />
                  </div>

                  <div className="rounded-2xl border border-[#E5DDD5] bg-[#FAF8F5] p-4">
                    <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FF5400]">
                      <MaterialIcon name="videocam" size={16} />
                      Video / Masterclass del módulo
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="text-xs font-bold text-[#4B5563]">Título del video</label>
                        <input
                          value={videoTitle}
                          onChange={(e) => setVideoTitle(e.target.value)}
                          placeholder="Ej: Flujo Git Flow en Deinsa"
                          className="mt-1 w-full rounded-xl border border-[#E5DDD5] bg-white px-3 py-2 text-xs outline-none focus:border-[#FF5400]"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-[#4B5563]">
                          URL del video (YouTube embed / enlace)
                        </label>
                        <input
                          value={videoUrl}
                          onChange={(e) => setVideoUrl(e.target.value)}
                          placeholder="https://www.youtube.com/embed/..."
                          className="mt-1 w-full rounded-xl border border-[#E5DDD5] bg-white px-3 py-2 text-xs outline-none focus:border-[#FF5400]"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "quiz" && (
                <div className="mt-6 space-y-4">
                  <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center">
                    <div className="flex items-start gap-2.5">
                      <MaterialIcon name="warning" size={18} className="mt-0.5 shrink-0 text-amber-600" />
                      <p className="text-xs text-amber-900">
                        Si eliminas una pregunta o vacías el quiz,{" "}
                        <strong>se elimina automáticamente para todos los pasantes de {leaderDept}</strong>.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handleAddQuizQuestion}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#111827] px-3.5 py-2 text-xs font-bold text-white hover:bg-black cursor-pointer"
                      >
                        <MaterialIcon name="add" size={14} />
                        Agregar pregunta
                      </button>
                      {quiz.length > 0 && (
                        <button
                          type="button"
                          onClick={handleClearAllQuiz}
                          className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-white px-3.5 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <MaterialIcon name="delete" size={14} />
                          Eliminar todo el quiz
                        </button>
                      )}
                    </div>
                  </div>

                  {quiz.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#D6CFC7] bg-[#FAF8F5] p-8 text-center">
                      <p className="text-sm font-bold text-[#111827]">
                        Este módulo no tiene preguntas de quiz para {leaderDept}.
                      </p>
                      <p className="mt-1 text-xs text-[#6B7280]">
                        Los pasantes de tu departamento podrán avanzar sin responder quiz hasta que agregues nuevas preguntas.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {quiz.map((q, qIdx) => (
                        <div
                          key={q.id}
                          className="rounded-2xl border border-[#E5DDD5] bg-[#FAF8F5] p-4"
                        >
                          <div className="mb-3 flex items-center justify-between gap-2">
                            <span className="rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#FF5400]">
                              Pregunta #{qIdx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteQuizQuestion(qIdx)}
                              className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-white px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <MaterialIcon name="delete" size={14} />
                              Eliminar pregunta para todos
                            </button>
                          </div>

                          <div className="space-y-3">
                            <div>
                              <label className="text-xs font-bold text-[#4B5563]">Enunciado</label>
                              <input
                                value={q.question}
                                onChange={(e) =>
                                  handleUpdateQuizQuestion(qIdx, { question: e.target.value })
                                }
                                className="mt-1 w-full rounded-xl border border-[#E5DDD5] bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-[#FF5400]"
                              />
                            </div>

                            <div className="grid gap-2 sm:grid-cols-2">
                              {q.options.map((opt, optIdx) => (
                                <div key={optIdx} className="flex items-center gap-2">
                                  <input
                                    type="radio"
                                    name={`correct-${q.id}`}
                                    checked={q.correctIndex === optIdx}
                                    onChange={() =>
                                      handleUpdateQuizQuestion(qIdx, { correctIndex: optIdx })
                                    }
                                    title="Marcar como respuesta correcta"
                                    className="accent-[#FF5400]"
                                  />
                                  <input
                                    value={opt}
                                    onChange={(e) =>
                                      handleUpdateQuizOption(qIdx, optIdx, e.target.value)
                                    }
                                    className="w-full rounded-xl border border-[#E5DDD5] bg-white px-3 py-1.5 text-xs outline-none focus:border-[#FF5400]"
                                  />
                                </div>
                              ))}
                            </div>

                            <div>
                              <label className="text-xs font-bold text-[#4B5563]">
                                Explicación (se muestra al validar)
                              </label>
                              <input
                                value={q.explanation}
                                onChange={(e) =>
                                  handleUpdateQuizQuestion(qIdx, { explanation: e.target.value })
                                }
                                className="mt-1 w-full rounded-xl border border-[#E5DDD5] bg-white px-3 py-1.5 text-xs outline-none focus:border-[#FF5400]"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === "documentos" && (
                <div className="mt-6 space-y-5">
                  <div className="rounded-2xl border border-[#E5DDD5] bg-[#FAF8F5] p-4">
                    <h3 className="text-sm font-bold text-[#111827]">
                      Agregar documento requerido o material del módulo
                    </h3>
                    <p className="mt-0.5 text-xs text-[#6B7280]">
                      Especifica qué documento deben subir o leer, dónde subirlo y por qué es necesario.
                    </p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <input
                        value={newDocTitle}
                        onChange={(e) => setNewDocTitle(e.target.value)}
                        placeholder="Nombre del documento (ej. Guía Git Flow PDF)"
                        className="rounded-xl border border-[#E5DDD5] bg-white px-3 py-2 text-xs outline-none focus:border-[#FF5400]"
                      />
                      <select
                        value={newDocType}
                        onChange={(e) =>
                          setNewDocType(e.target.value as ModuleDocument["docType"])
                        }
                        className="rounded-xl border border-[#E5DDD5] bg-white px-3 py-2 text-xs outline-none focus:border-[#FF5400]"
                      >
                        <option value="PDF / Guía">PDF / Guía</option>
                        <option value="Plantilla">Plantilla</option>
                        <option value="Repositorio">Repositorio</option>
                        <option value="Video">Video</option>
                        <option value="Enlace">Enlace</option>
                        <option value="Otro">Otro</option>
                      </select>
                      <input
                        value={newDocWhere}
                        onChange={(e) => setNewDocWhere(e.target.value)}
                        placeholder="Dónde subirlo / acceder (ej. Carpeta Drive R&D o PR en GitHub)"
                        className="rounded-xl border border-[#E5DDD5] bg-white px-3 py-2 text-xs outline-none focus:border-[#FF5400]"
                      />
                      <input
                        value={newDocWhy}
                        onChange={(e) => setNewDocWhy(e.target.value)}
                        placeholder="Por qué es necesario (ej. Validar ramas protegidas antes de pasar)"
                        className="rounded-xl border border-[#E5DDD5] bg-white px-3 py-2 text-xs outline-none focus:border-[#FF5400]"
                      />
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E5DDD5] bg-white px-3 py-2 text-xs font-semibold text-[#111827]">
                          <MaterialIcon name="upload_file" size={16} className="text-[#FF5400]" />
                          {newDocFileName || "Adjuntar archivo referencial (opcional)"}
                          <input
                            type="file"
                            className="hidden"
                            onChange={(e) =>
                              setNewDocFileName(e.target.files?.[0]?.name || "")
                            }
                          />
                        </label>
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#4B5563]">
                          <input
                            type="checkbox"
                            checked={newDocRequired}
                            onChange={(e) => setNewDocRequired(e.target.checked)}
                            className="accent-[#FF5400]"
                          />
                          Obligatorio
                        </label>
                      </div>
                      <button
                        type="button"
                        onClick={handleAddDocument}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#FF5400] px-4 py-2 text-xs font-bold text-white hover:bg-[#e64a00] cursor-pointer"
                      >
                        <MaterialIcon name="add" size={14} />
                        Agregar documento
                      </button>
                    </div>
                  </div>

                  {customDocuments.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#D6CFC7] p-6 text-center text-xs text-[#6B7280]">
                      Aún no has agregado documentos extra para este módulo.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {customDocuments.map((doc) => (
                        <div
                          key={doc.id}
                          className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E5DDD5] bg-white p-4 sm:flex-row sm:items-center"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-full bg-[#FFF4EE] px-2.5 py-0.5 text-[10px] font-bold text-[#FF5400]">
                                {doc.docType}
                              </span>
                              <span className="text-sm font-bold text-[#111827]">{doc.title}</span>
                              {doc.fileName && (
                                <span className="text-[11px] font-medium text-[#6B7280]">
                                  ({doc.fileName})
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs text-[#4B5563]">
                              <strong>Dónde:</strong> {doc.uploadWhere} · <strong>Por qué:</strong>{" "}
                              {doc.why}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveDocument(doc.id)}
                            className="inline-flex items-center gap-1 rounded-full border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <MaterialIcon name="delete" size={14} />
                            Quitar
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === "lecciones" && (
                <div className="mt-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-[#6B7280]">
                      Edita las lecciones que verá el pasante en el Paso 1 del módulo.
                    </p>
                    <button
                      type="button"
                      onClick={handleAddLesson}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#111827] px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                    >
                      <MaterialIcon name="add" size={14} />
                      Agregar lección
                    </button>
                  </div>

                  <div className="space-y-3">
                    {lessons.map((lesson, idx) => (
                      <div
                        key={lesson.id}
                        className="rounded-2xl border border-[#E5DDD5] bg-[#FAF8F5] p-4 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#FF5400]">
                            Lección {idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveLesson(idx)}
                            className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <MaterialIcon name="delete" size={13} />
                            Eliminar
                          </button>
                        </div>
                        <div className="grid gap-2.5 sm:grid-cols-3">
                          <input
                            value={lesson.title}
                            onChange={(e) =>
                              handleUpdateLesson(idx, { title: e.target.value })
                            }
                            placeholder="Título de la lección"
                            className="sm:col-span-2 rounded-xl border border-[#E5DDD5] bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-[#FF5400]"
                          />
                          <input
                            value={lesson.duration}
                            onChange={(e) =>
                              handleUpdateLesson(idx, { duration: e.target.value })
                            }
                            placeholder="Duración (ej. 12 min)"
                            className="rounded-xl border border-[#E5DDD5] bg-white px-3 py-2 text-xs outline-none focus:border-[#FF5400]"
                          />
                        </div>
                        <input
                          value={lesson.summary}
                          onChange={(e) =>
                            handleUpdateLesson(idx, { summary: e.target.value })
                          }
                          placeholder="Resumen breve"
                          className="w-full rounded-xl border border-[#E5DDD5] bg-white px-3 py-2 text-xs outline-none focus:border-[#FF5400]"
                        />
                        <textarea
                          rows={2}
                          value={lesson.keyPoints.join("\n")}
                          onChange={(e) =>
                            handleUpdateLesson(idx, {
                              keyPoints: e.target.value.split("\n"),
                            })
                          }
                          placeholder="Puntos clave (uno por línea)"
                          className="w-full rounded-xl border border-[#E5DDD5] bg-white px-3 py-2 text-xs outline-none focus:border-[#FF5400]"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "reto" && (
                <div className="mt-6 space-y-4">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FF5400]">
                    <MaterialIcon name="auto_awesome" size={16} />
                    Reto práctico a seguir (Paso 3)
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#4B5563]">Título del reto</label>
                    <input
                      value={practiceTitle}
                      onChange={(e) => setPracticeTitle(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#E5DDD5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-[#FF5400]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#4B5563]">
                      Descripción / Prueba a realizar
                    </label>
                    <textarea
                      rows={3}
                      value={practiceDescription}
                      onChange={(e) => setPracticeDescription(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#E5DDD5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#FF5400]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#4B5563]">
                      Checklist del entregable (uno por línea)
                    </label>
                    <textarea
                      rows={4}
                      value={practiceChecklistText}
                      onChange={(e) => setPracticeChecklistText(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#E5DDD5] bg-[#FAF8F5] px-3.5 py-2.5 text-xs outline-none focus:border-[#FF5400]"
                    />
                  </div>
                </div>
              )}
            </div>
          </section>
        )}
      </div>
        </>
      )}
    </div>
  );
}

export default function LiderModulosPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-3xl border border-[#E5DDD5] bg-white p-8 text-center text-sm font-semibold text-[#6B7280]">
          Cargando Módulos y Feedback...
        </div>
      }
    >
      <LiderModulosContent />
    </Suspense>
  );
}
