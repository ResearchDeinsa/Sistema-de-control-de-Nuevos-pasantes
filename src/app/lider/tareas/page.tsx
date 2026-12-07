"use client";

import React, { useEffect, useMemo, useState } from "react";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import {
  AdminStateService,
  PasanteTask,
  PasanteUser,
  SupervisorFeedback,
  TaskChecklistItem,
} from "@/src/services/adminStateService";

export default function LiderTareasPage() {
  const [activeTab, setActiveTab] = useState<"tasklist" | "feedback">("tasklist");
  const [tasks, setTasks] = useState<PasanteTask[]>([]);
  const [pasantes, setPasantes] = useState<PasanteUser[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [feedbacks, setFeedbacks] = useState<SupervisorFeedback[]>([]);

  // Filtros Tasklist
  const [sectionFilter, setSectionFilter] = useState<string>("Todas");
  const [pasanteFilter, setPasanteFilter] = useState<string>("all");
  const [selectedTaskId, setSelectedTaskId] = useState<string>("");
  const [notice, setNotice] = useState<string | null>(null);

  // Modal Crear / Editar Tarea
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState<PasanteTask | null>(null);
  const [formTitle, setFormTitle] = useState("");
  const [formTag, setFormTag] = useState("R&D · Desarrollo");
  const [formPasanteId, setFormPasanteId] = useState("all");
  const [formDept, setFormDept] = useState("Ingeniería - R&D");
  const [formSection, setFormSection] =
    useState<PasanteTask["section"]>("Para hoy");
  const [formDueDate, setFormDueDate] = useState("Hoy");
  const [formDesc, setFormDesc] = useState("");
  const [formChecklist, setFormChecklist] = useState<TaskChecklistItem[]>([]);
  const [newCheckItem, setNewCheckItem] = useState("");

  // Feedback tab state
  const [feedbackReply, setFeedbackReply] = useState("");
  const [selectedFeedbackId, setSelectedFeedbackId] = useState<string>("fb-1");

  useEffect(() => {
    const sync = () => {
      const taskList = AdminStateService.getTasks();
      setTasks(taskList);
      setPasantes(AdminStateService.getPasantes());
      setDepartments(AdminStateService.getDepartments());
      setFeedbacks(AdminStateService.getFeedbacks());

      setSelectedTaskId((prev) =>
        prev && taskList.some((t) => t.id === prev)
          ? prev
          : taskList[0]?.id || ""
      );
    };
    sync();
    return AdminStateService.subscribeLiveState(sync, 2000);
  }, []);

  function notify(msg: string) {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  }

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const matchSection =
        sectionFilter === "Todas" || t.section === sectionFilter;
      const matchPasante =
        pasanteFilter === "all" ||
        t.pasanteId === pasanteFilter ||
        t.pasanteId === "all";
      return matchSection && matchPasante;
    });
  }, [tasks, sectionFilter, pasanteFilter]);

  const selectedTask =
    filteredTasks.find((t) => t.id === selectedTaskId) ||
    tasks.find((t) => t.id === selectedTaskId) ||
    filteredTasks[0];

  function openCreateTask() {
    setEditingTask(null);
    setFormTitle("");
    setFormTag("R&D · Desarrollo");
    setFormPasanteId("all");
    setFormDept(departments[0] || "Ingeniería - R&D");
    setFormSection("Para hoy");
    setFormDueDate("Hoy");
    setFormDesc("");
    setFormChecklist([
      { id: `chk-${Date.now()}-1`, label: "Completar implementación", done: false },
    ]);
    setNewCheckItem("");
    setShowTaskModal(true);
  }

  function openEditTask(t: PasanteTask) {
    setEditingTask(t);
    setFormTitle(t.title);
    setFormTag(t.tag);
    setFormPasanteId(t.pasanteId);
    setFormDept(t.department || departments[0] || "Ingeniería - R&D");
    setFormSection(t.section);
    setFormDueDate(t.dueDate);
    setFormDesc(t.description);
    setFormChecklist(t.checklist ? [...t.checklist] : []);
    setNewCheckItem("");
    setShowTaskModal(true);
  }

  function handleSaveTaskModal(e: React.FormEvent) {
    e.preventDefault();
    if (!formTitle.trim()) return;

    if (editingTask) {
      const updated: PasanteTask = {
        ...editingTask,
        title: formTitle.trim(),
        tag: formTag.trim() || "R&D",
        pasanteId: formPasanteId,
        department: formDept,
        section: formSection,
        dueDate: formDueDate.trim() || "Hoy",
        description: formDesc.trim(),
        checklist: formChecklist,
      };
      AdminStateService.updateTask(updated);
      notify(`Tarea "${updated.title}" actualizada.`);
    } else {
      const created = AdminStateService.createTask({
        pasanteId: formPasanteId,
        department: formDept,
        title: formTitle.trim(),
        tag: formTag.trim() || "R&D",
        section: formSection,
        dueDate: formDueDate.trim() || "Hoy",
        reviewer: "Supervisor R&D",
        description: formDesc.trim(),
        checklist: formChecklist,
        status: "pendiente",
      });
      setSelectedTaskId(created.id);
      notify(`Tarea "${created.title}" creada en el Tasklist.`);
    }
    setShowTaskModal(false);
  }

  function handleToggleChecklistItem(task: PasanteTask, itemId: string) {
    const nextChecklist = (task.checklist || []).map((c) =>
      c.id === itemId ? { ...c, done: !c.done } : c
    );
    AdminStateService.updateTask({ ...task, checklist: nextChecklist });
  }

  function handleChangeTaskStatus(
    task: PasanteTask,
    status: PasanteTask["status"]
  ) {
    const section =
      status === "aprobado"
        ? "Entregadas"
        : task.section === "Entregadas"
        ? "Para hoy"
        : task.section;
    AdminStateService.updateTask({ ...task, status, section });
    notify(`Estado de "${task.title}" actualizado a ${status}.`);
  }

  function handleDeleteTask(task: PasanteTask) {
    AdminStateService.deleteTask(task.id);
    notify(`Tarea "${task.title}" eliminada del Tasklist.`);
  }

  const activeFeedback =
    feedbacks.find((f) => f.id === selectedFeedbackId) || feedbacks[0];

  function handleSendSupervisorNote(e: React.FormEvent) {
    e.preventDefault();
    if (!feedbackReply.trim() || !activeFeedback) return;
    AdminStateService.addFeedbackReply(
      activeFeedback.id,
      feedbackReply.trim(),
      false
    );
    setFeedbackReply("");
  }

  return (
    <div className="space-y-6">
      {/* Encabezado + Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
            CRUD DE TASKLIST &amp; EVALUACIÓN TÉCNICA
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#121316] tracking-tight">
            Gestión de tareas (Tasklist) y entregas
          </h1>
          <p className="mt-1 text-xs text-[#6C707A]">
            Crea, edita, organiza con checklists y elimina tareas en tiempo real para los pasantes de tu departamento.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="flex rounded-2xl bg-[#EBE6DC] p-1 border border-[#DDD6C9]">
            <button
              type="button"
              onClick={() => setActiveTab("tasklist")}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                activeTab === "tasklist"
                  ? "bg-[#18191E] text-white"
                  : "text-neutral-600 hover:text-[#121316]"
              }`}
            >
              Tasklist CRUD ({tasks.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("feedback")}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                activeTab === "feedback"
                  ? "bg-[#18191E] text-white"
                  : "text-neutral-600 hover:text-[#121316]"
              }`}
            >
              Feedback ({feedbacks.length})
            </button>
          </div>

          {activeTab === "tasklist" && (
            <button
              type="button"
              onClick={openCreateTask}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-[#F05A28] px-4 py-2 text-xs font-bold text-white shadow-md hover:bg-[#E04D1B] cursor-pointer"
            >
              <MaterialIcon name="checklist" size={15} />
              <span>+ Nueva tarea</span>
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-bold text-emerald-900">
          <MaterialIcon name="check_circle" size={16} className="text-emerald-600" />
          <span>{notice}</span>
        </div>
      )}

      {activeTab === "tasklist" ? (
        <div className="space-y-4">
          {/* Filtros Tasklist */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(["Todas", "Para hoy", "Esta semana", "Entregadas"] as const).map(
                (sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setSectionFilter(sec)}
                    className={`rounded-full px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      sectionFilter === sec
                        ? "bg-[#F05A28] text-white"
                        : "bg-white border border-[#EAE5DB] text-neutral-600 hover:text-[#121316]"
                    }`}
                  >
                    {sec}
                  </button>
                )
              )}
            </div>

            <select
              value={pasanteFilter}
              onChange={(e) => setPasanteFilter(e.target.value)}
              className="rounded-xl border border-[#E5DFD5] bg-white px-3 py-1.5 text-xs font-semibold text-[#121316] outline-none focus:border-[#F05A28]"
            >
              <option value="all">Todos los pasantes</option>
              {pasantes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.department})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Lista Tasklist (6 de 12) */}
            <div className="lg:col-span-6 space-y-2.5">
              {filteredTasks.length === 0 ? (
                <div className="rounded-3xl border border-[#EAE5DB] bg-white p-10 text-center text-xs text-neutral-500">
                  No hay tareas en esta sección. Crea una nueva tarea para comenzar.
                </div>
              ) : (
                filteredTasks.map((t) => {
                  const isSelected = t.id === selectedTask?.id;
                  const doneItems = (t.checklist || []).filter((c) => c.done).length;
                  const totalItems = (t.checklist || []).length;
                  const targetName =
                    t.pasanteId === "all"
                      ? `Todos · ${t.department || "R&D"}`
                      : pasantes.find((p) => p.id === t.pasanteId)?.name ||
                        "Pasante";

                  return (
                    <div
                      key={t.id}
                      onClick={() => setSelectedTaskId(t.id)}
                      className={`rounded-2xl border p-4 transition-all cursor-pointer ${
                        isSelected
                          ? "border-[#F05A28] bg-white shadow-md ring-2 ring-[#F05A28]/20"
                          : "border-[#EAE5DB] bg-white hover:bg-[#FAF7F2]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                t.status === "aprobado"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : t.status === "entregado"
                                  ? "bg-blue-100 text-blue-800"
                                  : t.status === "cambios_solicitados"
                                  ? "bg-red-100 text-red-700"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {t.status}
                            </span>
                            <span className="rounded-md bg-neutral-100 px-2 py-0.5 text-[10px] font-semibold text-neutral-600">
                              {t.section} · {t.dueDate}
                            </span>
                          </div>
                          <p className="text-sm font-extrabold text-[#121316]">
                            {t.title}
                          </p>
                          <p className="text-[11px] text-neutral-500">
                            {targetName} · {t.tag}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditTask(t);
                            }}
                            title="Editar tarea"
                            className="rounded-lg border border-[#EAE5DB] bg-[#FAF7F2] p-1.5 text-neutral-600 hover:text-[#121316] cursor-pointer"
                          >
                            <MaterialIcon name="edit" size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteTask(t);
                            }}
                            title="Eliminar tarea"
                            className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-600 hover:bg-red-100 cursor-pointer"
                          >
                            <MaterialIcon name="delete" size={14} />
                          </button>
                        </div>
                      </div>

                      {totalItems > 0 && (
                        <div className="mt-3 pt-2 border-t border-[#EAE5DB] flex items-center justify-between text-[11px] text-neutral-500">
                          <span>Checklist de subtareas</span>
                          <span className="font-bold text-[#121316]">
                            {doneItems}/{totalItems} completadas
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Detalle Interactivo del Tasklist (6 de 12) */}
            {selectedTask && (
              <div className="lg:col-span-6 rounded-3xl border border-[#EAE5DB] bg-white p-6 shadow-2xs space-y-5">
                <div className="flex items-start justify-between gap-3 border-b border-[#EAE5DB] pb-4">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#F05A28]">
                      {selectedTask.section} · {selectedTask.dueDate}
                    </span>
                    <h2 className="text-lg font-black text-[#121316] mt-0.5">
                      {selectedTask.title}
                    </h2>
                    <p className="text-xs text-neutral-500 mt-1">
                      {selectedTask.description}
                    </p>
                  </div>
                </div>

                {/* Checklist interactivo */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#121316]">
                      Checklist (Tasklist)
                    </h3>
                    <button
                      type="button"
                      onClick={() => openEditTask(selectedTask)}
                      className="text-[11px] font-bold text-[#F05A28] hover:underline cursor-pointer"
                    >
                      Editar ítems
                    </button>
                  </div>

                  {(!selectedTask.checklist ||
                    selectedTask.checklist.length === 0) ? (
                    <p className="text-xs text-neutral-400">
                      Sin subtareas en el checklist.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {selectedTask.checklist.map((item) => (
                        <label
                          key={item.id}
                          className="flex items-center gap-2.5 rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] p-2.5 text-xs cursor-pointer hover:bg-[#F3EDE2]"
                        >
                          <input
                            type="checkbox"
                            checked={item.done}
                            onChange={() =>
                              handleToggleChecklistItem(selectedTask, item.id)
                            }
                            className="h-4 w-4 accent-[#F05A28]"
                          />
                          <span
                            className={
                              item.done
                                ? "line-through text-neutral-400"
                                : "font-semibold text-[#121316]"
                            }
                          >
                            {item.label}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>

                {/* Evidencia enviada por el pasante */}
                {selectedTask.submissionLink && (
                  <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs space-y-1">
                    <p className="font-extrabold text-blue-900">
                      Entregable enviado por el pasante:
                    </p>
                    <a
                      href={selectedTask.submissionLink}
                      target="_blank"
                      rel="noreferrer"
                      className="block truncate font-semibold text-blue-700 underline"
                    >
                      {selectedTask.submissionLink}
                    </a>
                    {selectedTask.noteForSupervisor && (
                      <p className="text-blue-900">
                        <strong>Nota:</strong> {selectedTask.noteForSupervisor}
                      </p>
                    )}
                  </div>
                )}

                {/* Control de estado */}
                <div className="pt-3 border-t border-[#EAE5DB] space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                    Cambiar estado de la tarea
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: "pendiente", label: "Pendiente" },
                        { id: "entregado", label: "En revisión" },
                        { id: "aprobado", label: "Aprobar" },
                        { id: "cambios_solicitados", label: "Pedir cambios" },
                      ] as const
                    ).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => handleChangeTaskStatus(selectedTask, st.id)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                          selectedTask.status === st.id
                            ? "bg-[#18191E] text-white"
                            : "border border-[#EAE5DB] bg-[#FAF7F2] text-neutral-700 hover:bg-[#EAE5DB]"
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* TAB FEEDBACK ORIGINAL PRESERVADA */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 rounded-3xl border border-[#EAE5DB] bg-white p-6 shadow-2xs space-y-4">
            <h2 className="text-base font-extrabold text-[#121316]">
              Entregables en revisión
            </h2>

            <div className="space-y-2.5">
              {feedbacks.map((fb) => (
                <div
                  key={fb.id}
                  onClick={() => setSelectedFeedbackId(fb.id)}
                  className={`rounded-2xl border p-4 transition-all cursor-pointer ${
                    fb.id === selectedFeedbackId
                      ? "border-[#F05A28] bg-white shadow-md ring-2 ring-[#F05A28]/20"
                      : "border-[#EAE5DB] bg-[#FAF7F2] hover:bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-800">
                      {fb.status}
                    </span>
                    <span className="text-[10px] font-semibold text-neutral-400">
                      {fb.submittedTimeAgo}
                    </span>
                  </div>
                  <p className="text-sm font-extrabold text-[#121316]">{fb.title}</p>
                  <p className="text-xs text-neutral-400 mt-0.5">{fb.moduleCode}</p>
                </div>
              ))}
            </div>
          </div>

          {activeFeedback && (
            <div className="lg:col-span-7 rounded-3xl border border-[#EAE5DB] bg-white p-6 sm:p-7 shadow-2xs space-y-5 flex flex-col justify-between">
              <div className="space-y-3">
                <h3 className="text-lg font-black text-[#121316]">
                  {activeFeedback.title}
                </h3>
                {activeFeedback.messages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`rounded-2xl p-3.5 text-xs leading-relaxed ${
                      m.role === "supervisor"
                        ? "bg-[#FAF7F2] border border-[#EAE5DB]"
                        : "bg-orange-50 border border-orange-100 ml-4"
                    }`}
                  >
                    <div className="flex justify-between items-center mb-1 text-[10px] font-bold text-neutral-500">
                      <span>{m.author}</span>
                      <span>{m.time}</span>
                    </div>
                    <p className="text-[#121316] font-medium">{m.text}</p>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleSendSupervisorNote}
                className="pt-4 border-t border-[#EAE5DB] space-y-3"
              >
                <textarea
                  rows={2}
                  placeholder="Escribe tus observaciones como supervisor..."
                  value={feedbackReply}
                  onChange={(e) => setFeedbackReply(e.target.value)}
                  className="w-full rounded-2xl border border-[#E5DFD5] bg-[#FAF7F2] p-3 text-xs outline-none focus:bg-white focus:border-[#F05A28]"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={!feedbackReply.trim()}
                    className="rounded-xl bg-[#F05A28] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#E04D1B] disabled:opacity-40 cursor-pointer"
                  >
                    Enviar respuesta de supervisor
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* MODAL CREAR / EDITAR TAREA (TASKLIST CRUD) */}
      {showTaskModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs overflow-y-auto">
          <div className="my-8 w-full max-w-lg rounded-3xl border border-[#EAE5DB] bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#EAE5DB] pb-3">
              <h3 className="text-base font-extrabold text-[#121316]">
                {editingTask ? "Editar tarea del Tasklist" : "Nueva tarea en Tasklist"}
              </h3>
              <button
                type="button"
                onClick={() => setShowTaskModal(false)}
                className="rounded-lg p-1 text-neutral-400 hover:text-neutral-700 cursor-pointer"
              >
                <MaterialIcon name="close" size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveTaskModal} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold uppercase text-[#121316] mb-1">
                  Título de la tarea
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Ej: Subir esquema RLS y pruebas unitarias"
                  className="w-full rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] p-2.5 outline-none focus:bg-white focus:border-[#F05A28]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold uppercase text-[#121316] mb-1">
                    Pasante asignado
                  </label>
                  <select
                    value={formPasanteId}
                    onChange={(e) => setFormPasanteId(e.target.value)}
                    className="w-full rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] p-2.5 font-semibold outline-none"
                  >
                    <option value="all">Todos en el departamento</option>
                    {pasantes.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold uppercase text-[#121316] mb-1">
                    Departamento
                  </label>
                  <select
                    value={formDept}
                    onChange={(e) => setFormDept(e.target.value)}
                    className="w-full rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] p-2.5 font-semibold outline-none"
                  >
                    {departments.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold uppercase text-[#121316] mb-1">
                    Sección
                  </label>
                  <select
                    value={formSection}
                    onChange={(e) =>
                      setFormSection(e.target.value as PasanteTask["section"])
                    }
                    className="w-full rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] p-2.5 font-semibold outline-none"
                  >
                    <option value="Para hoy">Para hoy</option>
                    <option value="Esta semana">Esta semana</option>
                    <option value="Entregadas">Entregadas</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold uppercase text-[#121316] mb-1">
                    Fecha límite
                  </label>
                  <input
                    type="text"
                    value={formDueDate}
                    onChange={(e) => setFormDueDate(e.target.value)}
                    placeholder="Hoy / Vie 27"
                    className="w-full rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] p-2.5 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase text-[#121316] mb-1">
                    Etiqueta
                  </label>
                  <input
                    type="text"
                    value={formTag}
                    onChange={(e) => setFormTag(e.target.value)}
                    className="w-full rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] p-2.5 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold uppercase text-[#121316] mb-1">
                  Descripción
                </label>
                <textarea
                  rows={2}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Detalle de lo que debe entregar el pasante..."
                  className="w-full rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] p-2.5 outline-none focus:bg-white focus:border-[#F05A28]"
                />
              </div>

              {/* Checklist Builder */}
              <div className="rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2] p-3 space-y-2">
                <p className="font-extrabold text-[#121316]">
                  Subtareas del Checklist ({formChecklist.length})
                </p>
                {formChecklist.map((chk, idx) => (
                  <div key={chk.id} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={chk.label}
                      onChange={(e) => {
                        const copy = [...formChecklist];
                        copy[idx].label = e.target.value;
                        setFormChecklist(copy);
                      }}
                      className="flex-1 rounded-lg border border-[#E5DFD5] bg-white p-1.5 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setFormChecklist(formChecklist.filter((c) => c.id !== chk.id))
                      }
                      className="text-red-500 hover:text-red-700 cursor-pointer"
                    >
                      <MaterialIcon name="delete" size={14} />
                    </button>
                  </div>
                ))}
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    placeholder="Agregar punto al checklist..."
                    value={newCheckItem}
                    onChange={(e) => setNewCheckItem(e.target.value)}
                    className="flex-1 rounded-lg border border-[#E5DFD5] bg-white p-1.5 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newCheckItem.trim()) return;
                      setFormChecklist([
                        ...formChecklist,
                        {
                          id: `chk-${Date.now()}`,
                          label: newCheckItem.trim(),
                          done: false,
                        },
                      ]);
                      setNewCheckItem("");
                    }}
                    className="rounded-lg bg-[#18191E] px-3 py-1.5 font-bold text-white cursor-pointer"
                  >
                    + Ítem
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowTaskModal(false)}
                  className="rounded-xl border border-[#EAE5DB] px-4 py-2 font-bold text-neutral-600 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#F05A28] px-4 py-2 font-bold text-white hover:bg-[#E04D1B] cursor-pointer"
                >
                  {editingTask ? "Guardar tarea" : "Crear tarea"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
