"use client";

import React, { useState, useEffect } from "react";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import { AdminStateService, PasanteTask } from "@/src/services/adminStateService";
import { useDashboard } from "@/src/components/dashboard/DashboardProvider";

export default function PasanteTareasPage() {
  const { profile } = useDashboard();
  const [tasks, setTasks] = useState<PasanteTask[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<string>("");
  const [prUrl, setPrUrl] = useState("");
  const [supervisorNote, setSupervisorNote] = useState("");
  const [submittedNotice, setSubmittedNotice] = useState(false);

  useEffect(() => {
    const sync = () => {
      const current = AdminStateService.getCurrentPasante(profile.email);
      const allTasks = AdminStateService.getTasks();
      const visible = allTasks.filter((t) => {
        if (!current) return true;
        const forMe = t.pasanteId === "all" || t.pasanteId === current.id;
        const sameDept =
          !t.department ||
          current.department === "Sin asignar" ||
          t.department === current.department;
        return forMe && sameDept;
      });
      setTasks(visible);
      setSelectedTaskId((prev) =>
        prev && visible.some((t) => t.id === prev) ? prev : visible[0]?.id || ""
      );
    };
    sync();
    return AdminStateService.subscribeLiveState(sync, 2000);
  }, [profile.email]);

  function handleToggleCheck(task: PasanteTask, chkId: string) {
    const nextChecklist = (task.checklist || []).map((c) =>
      c.id === chkId ? { ...c, done: !c.done } : c
    );
    AdminStateService.updateTask({ ...task, checklist: nextChecklist });
  }

  const selectedTask = tasks.find((t) => t.id === selectedTaskId) || tasks[0];

  function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTask || !prUrl) return;

    AdminStateService.submitTaskReview(selectedTask.id, prUrl, supervisorNote);
    setSubmittedNotice(true);
    setTimeout(() => setSubmittedNotice(false), 3500);
    setPrUrl("");
    setSupervisorNote("");
  }

  const todayTasks = tasks.filter((t) => t.section === "Para hoy");
  const thisWeekTasks = tasks.filter((t) => t.section === "Esta semana");
  const doneTasks = tasks.filter((t) => t.section === "Entregadas" || t.status === "aprobado");

  return (
    <div className="space-y-6">
      {/* Encabezado Principal (Imagen 7) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
            MI ESPACIO
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#121316] tracking-tight">
            Mis tareas
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-2xl border border-[#EAE5DB] bg-white px-3.5 py-1.5 text-xs font-bold text-[#121316] shadow-2xs">
            Proyecto: Plataforma Onboarding
          </span>
          <span className="rounded-2xl bg-[#121316] px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs">
            {doneTasks.length} de {tasks.length} hechas
          </span>
        </div>
      </div>

      {submittedNotice && (
        <div className="flex items-center gap-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-xs font-bold text-emerald-800 shadow-xs animate-in fade-in">
          <MaterialIcon name="verified_user" size={18} className="text-emerald-600 shrink-0" />
          <span>¡Entregable enviado al supervisor con éxito para su revisión técnica!</span>
        </div>
      )}

      {/* Grid: Lista de Tareas (7 de 12) + Panel de Detalle y Envío (5 de 12) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Lista de Tareas Agrupadas (Imagen 7) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Para hoy */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-black uppercase tracking-wider text-[#121316]">
                Para hoy
              </h2>
              <span className="rounded-full bg-[#EBE6DC] px-2 py-0.2 text-[10px] font-extrabold text-neutral-700">
                {todayTasks.length}
              </span>
            </div>

            <div className="space-y-2">
              {todayTasks.map((t) => (
                <div
                  key={t.id}
                  onClick={() => setSelectedTaskId(t.id)}
                  className={`flex items-center justify-between gap-3 rounded-2xl border p-4 transition-all cursor-pointer ${
                    t.id === selectedTaskId
                      ? "border-[#F05A28] bg-white shadow-md ring-2 ring-[#F05A28]/20"
                      : "border-[#EAE5DB] bg-white hover:bg-[#FAF7F2]"
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="mt-0.5 h-4 w-4 rounded-md border-2 border-neutral-300" />
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-extrabold text-[#121316] truncate">
                        {t.title}
                      </p>
                      <span className="inline-block rounded-md bg-orange-100/70 text-orange-800 px-2 py-0.5 text-[10px] font-bold mt-1">
                        {t.tag}
                      </span>
                    </div>
                  </div>
                  <span className="rounded-full bg-red-100 text-red-700 px-2.5 py-0.5 text-[10px] font-bold shrink-0">
                    {t.dueDate}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Esta semana */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-black uppercase tracking-wider text-[#121316]">
                Esta semana
              </h2>
              <span className="rounded-full bg-[#EBE6DC] px-2 py-0.2 text-[10px] font-extrabold text-neutral-700">
                {thisWeekTasks.length}
              </span>
            </div>

            <div className="space-y-2">
              {thisWeekTasks.map((t) => (
                <div
                  key={t.id}
                  onClick={() => setSelectedTaskId(t.id)}
                  className={`flex items-center justify-between gap-3 rounded-2xl border p-4 transition-all cursor-pointer ${
                    t.id === selectedTaskId
                      ? "border-[#F05A28] bg-white shadow-md ring-2 ring-[#F05A28]/20"
                      : "border-[#EAE5DB] bg-white hover:bg-[#FAF7F2]"
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="mt-0.5 h-4 w-4 rounded-md border-2 border-neutral-300" />
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-extrabold text-[#121316] truncate">
                        {t.title}
                      </p>
                      <span className="inline-block rounded-md bg-neutral-100 text-neutral-700 px-2 py-0.5 text-[10px] font-bold mt-1">
                        {t.tag}
                      </span>
                    </div>
                  </div>
                  <span className="rounded-full bg-orange-100 text-orange-800 px-2.5 py-0.5 text-[10px] font-bold shrink-0">
                    {t.dueDate}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Entregadas */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-black uppercase tracking-wider text-[#121316]">
                Entregadas
              </h2>
              <span className="rounded-full bg-[#EBE6DC] px-2 py-0.2 text-[10px] font-extrabold text-neutral-700">
                {doneTasks.length}
              </span>
            </div>

            <div className="space-y-2">
              {doneTasks.map((t) => (
                <div
                  key={t.id}
                  onClick={() => setSelectedTaskId(t.id)}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2] p-4 opacity-80"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="mt-0.5 flex h-4 w-4 items-center justify-center rounded-md bg-emerald-600 text-white">
                      <MaterialIcon name="check" size={12} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-neutral-700 line-through truncate">
                        {t.title}
                      </p>
                      <span className="inline-block text-[10px] text-neutral-400 mt-0.5">
                        {t.tag}
                      </span>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-[10px] font-bold shrink-0">
                    Entregada
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Panel Lateral de Detalle y Envío (Exacto a Imagen 7) */}
        {selectedTask && (
          <div className="lg:col-span-5 rounded-3xl border border-[#EAE5DB] bg-white p-6 shadow-2xs space-y-4">
            <div className="flex flex-wrap gap-1.5">
              <span className="rounded-full bg-blue-100 text-blue-800 px-2.5 py-0.5 text-[10px] font-bold">
                Gemini API
              </span>
              <span className="rounded-full bg-neutral-100 text-neutral-700 px-2.5 py-0.5 text-[10px] font-bold">
                Agente Evaluador de Código
              </span>
            </div>

            <h3 className="text-lg font-black text-[#121316]">
              {selectedTask.title}
            </h3>

            <p className="text-xs text-neutral-600 leading-relaxed">
              {selectedTask.description}
            </p>

            {selectedTask.checklist && selectedTask.checklist.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                  Checklist de tareas
                </p>
                {selectedTask.checklist.map((chk) => (
                  <label
                    key={chk.id}
                    className="flex items-center gap-2 rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] p-2 text-xs cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={chk.done}
                      onChange={() => handleToggleCheck(selectedTask, chk.id)}
                      className="h-4 w-4 accent-[#F05A28]"
                    />
                    <span className={chk.done ? "line-through text-neutral-400" : "font-semibold text-[#121316]"}>
                      {chk.label}
                    </span>
                  </label>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 py-2">
              <div className="rounded-2xl bg-[#FAF7F2] border border-[#EAE5DB] p-3">
                <span className="text-[10px] font-bold uppercase text-neutral-400">ENTREGA</span>
                <p className="text-xs font-black text-[#121316] mt-0.5">Lun 23 nov</p>
              </div>
              <div className="rounded-2xl bg-[#FAF7F2] border border-[#EAE5DB] p-3">
                <span className="text-[10px] font-bold uppercase text-neutral-400">REVISA</span>
                <p className="text-xs font-black text-[#121316] mt-0.5">{selectedTask.reviewer}</p>
              </div>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-3.5 pt-2 border-t border-[#EAE5DB]">
              <div>
                <label className="block text-[11px] font-bold uppercase text-[#121316] mb-1">
                  Enlace del entregable (PR, repo o demo)
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://github.com/.../pull/..."
                  value={prUrl}
                  onChange={(e) => setPrUrl(e.target.value)}
                  className="w-full rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] p-2.5 text-xs text-[#121316] outline-none focus:bg-white focus:border-[#F05A28]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-[#121316] mb-1">
                  Nota para el supervisor
                </label>
                <textarea
                  rows={3}
                  placeholder="Qué hiciste, qué te faltó, dudas..."
                  value={supervisorNote}
                  onChange={(e) => setSupervisorNote(e.target.value)}
                  className="w-full rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] p-2.5 text-xs text-[#121316] outline-none focus:bg-white focus:border-[#F05A28]"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-2xl bg-[#F05A28] py-3 text-xs font-bold text-white shadow-md hover:bg-[#E04D1B] transition-colors cursor-pointer"
              >
                Enviar a revisión
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
