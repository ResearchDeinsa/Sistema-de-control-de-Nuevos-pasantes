"use client";

import React, { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { ONBOARDING_MODULES } from "@/src/services/onboardingModules";
import {
  useDashboard,
  type ModuleStatus,
} from "@/src/components/dashboard/DashboardProvider";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import { ModuleCard } from "@/src/components/dashboard/ModuleCard";
import {
  AdminStateService,
  type MergedOnboardingModule,
} from "@/src/services/adminStateService";

type StatusFilter = "all" | ModuleStatus;

export default function ModulesPage() {
  const {
    profile,
    isSuperAdminPreview,
    isFixedIngenieros,
    completedCount,
    totalModules,
    allModulesCompleted,
    activeModule,
    getModuleStatus,
    getModuleProgressPercent,
  } = useDashboard();

  const [filter, setFilter] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");
  const [isPendingDept, setIsPendingDept] = useState(false);
  const [pasanteDept, setPasanteDept] = useState<string>("Research and Developer");
  const [mergedModules, setMergedModules] = useState<MergedOnboardingModule[]>(
    () => AdminStateService.getMergedOnboardingModules("Research and Developer")
  );

  useEffect(() => {
    const syncDeptAndModules = () => {
      const list = AdminStateService.getPasantes();
      const currEmail =
        (typeof window !== "undefined" &&
          window.localStorage.getItem("deinsa_lap_current_user_email")) ||
        profile.email;
      const found = list.find(
        (p) => p.email.toLowerCase() === currEmail?.toLowerCase()
      );
      if (
        !isSuperAdminPreview &&
        !isFixedIngenieros &&
        found &&
        (found.status === "pendiente_departamento" ||
          found.department === "Sin asignar")
      ) {
        setIsPendingDept(true);
        setPasanteDept("Sin asignar");
        setMergedModules(
          AdminStateService.getMergedOnboardingModules("Research and Developer")
        );
      } else {
        const dept =
          found?.department && found.department !== "Sin asignar"
            ? found.department
            : "Research and Developer";
        setIsPendingDept(false);
        setPasanteDept(dept);
        setMergedModules(AdminStateService.getMergedOnboardingModules(dept));
      }
    };

    syncDeptAndModules();
    return AdminStateService.subscribeLiveState(syncDeptAndModules, 2000);
  }, [isFixedIngenieros, isSuperAdminPreview, profile.email]);

  const filteredModules = useMemo(() => {
    const q = query.trim().toLowerCase();
    return mergedModules.filter((mod) => {
      const st = getModuleStatus(mod.id);
      if (filter !== "all" && st !== filter) return false;
      if (!q) return true;
      return (
        mod.technology.toLowerCase().includes(q) ||
        mod.whatInternLearns.toLowerCase().includes(q) ||
        mod.suggestedFormat.toLowerCase().includes(q)
      );
    });
  }, [filter, getModuleStatus, mergedModules, query]);

  const filterButtons: { id: StatusFilter; label: string }[] = [
    { id: "all", label: `Todos (${totalModules})` },
    { id: "unlocked", label: "Disponible" },
    { id: "completed", label: `Completados (${completedCount})` },
    {
      id: "locked",
      label: `Bloqueados (${Math.max(0, totalModules - completedCount - (allModulesCompleted ? 0 : 1))})`,
    },
  ];

  return (
    <div className="space-y-10 pb-12">
      {/* Cabecera */}
      <header className="no-print flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-neutral-100 pb-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#F05A28]">
            Ruta formativa progresiva · 8 tecnologías clave
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#121316]">
            Módulos de enseñanza
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#6C707A]">
            Cada módulo incluye lecciones guiadas, evaluación rápida y reto práctico.
            Los módulos permanecen bloqueados hasta aprobar el anterior.
          </p>
        </div>

        {isPendingDept && (
          <div className="w-full rounded-2xl border-2 border-dashed border-[#F05A28]/40 bg-[#FFF5EF] p-5 flex flex-col sm:flex-row items-center justify-between gap-4 animate-in fade-in">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F05A28] text-white">
                <MaterialIcon name="lock" size={20} />
              </div>
              <div>
                <p className="text-xs font-black text-[#121316]">
                  Módulos bloqueados · En espera de asignación de departamento
                </p>
                <p className="text-[11px] text-neutral-600 mt-0.5">
                  Tu perfil está registrado. Tu Líder de Sector debe asignarte a tu departamento (ej. Ingeniería R&amp;D) para desbloquear el acceso a tus módulos.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href="/dashboard/chat"
                className="rounded-xl bg-[#F05A28] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#E04D1B] transition-colors"
              >
                Chat con mi líder
              </Link>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          {!allModulesCompleted && (
            <Link
              href={`/dashboard/modulos/${activeModule.slug}`}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F05A28] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#E04D1B]"
            >
              Continuar: {activeModule.shortTitle}
              <MaterialIcon name="arrow_forward" size={16} />
            </Link>
          )}
          <Link
            href="/dashboard/certificado"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAE5DB] bg-white px-4 py-2.5 text-xs font-semibold text-[#121316] hover:border-[#F05A28] hover:text-[#F05A28]"
          >
            <MaterialIcon name="workspace_premium" size={16} className="text-[#F05A28]" />
            Ir al certificado final
          </Link>
        </div>
      </header>

      {/* Filtros y búsqueda */}
      <section className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {filterButtons.map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setFilter(btn.id)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                filter === btn.id
                  ? "border-neutral-900 bg-neutral-900 text-white"
                  : "border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300 hover:text-neutral-900"
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <MaterialIcon
            name="search"
            size={18}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrar por tecnología..."
            aria-label="Filtrar por tecnología"
            className="w-full rounded-full border border-neutral-200 bg-white py-2 pl-10 pr-4 text-xs text-neutral-900 placeholder:text-neutral-400 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
          />
        </div>
      </section>

      {/* Grid de los 8 módulos */}
      <section className="no-print">
        {filteredModules.length === 0 ? (
          <div className="rounded-2xl border border-neutral-200 bg-white p-10 text-center">
            <MaterialIcon name="filter_list_off" size={30} className="text-neutral-400" />
            <p className="mt-2 text-sm font-semibold text-neutral-800">
              No hay módulos que coincidan con este filtro.
            </p>
            <button
              type="button"
              onClick={() => {
                setFilter("all");
                setQuery("");
              }}
              className="mt-3 text-xs font-semibold text-orange-600 hover:underline"
            >
              Mostrar todos los módulos
            </button>
          </div>
        ) : (
          <div
            className={`grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 ${
              isPendingDept ? "pointer-events-none opacity-45 select-none" : ""
            }`}
          >
            {filteredModules.map((mod) => {
              const prevMod =
                mod.order > 1 ? ONBOARDING_MODULES[mod.order - 2] : undefined;
              return (
                <ModuleCard
                  key={mod.id}
                  module={mod}
                  status={isPendingDept ? "locked" : getModuleStatus(mod.id)}
                  progressPercent={isPendingDept ? 0 : getModuleProgressPercent(mod)}
                  previousModuleName={prevMod?.shortTitle}
                />
              );
            })}
          </div>
        )}
      </section>

      {/* Documentos, pruebas y retos configurados en vivo por el Supervisor */}
      {!isPendingDept &&
        mergedModules.some(
          (m) =>
            (m.customDocuments && m.customDocuments.length > 0) ||
            Boolean(m.whyImportant)
        ) && (
          <section className="no-print space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#F05A28]">
                  ACTUALIZADO EN VIVO · {pasanteDept}
                </span>
                <h2 className="text-lg font-extrabold text-[#121316]">
                  Materiales, documentos y retos personalizados del departamento
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {mergedModules
                .filter(
                  (m) =>
                    (m.customDocuments && m.customDocuments.length > 0) ||
                    Boolean(m.whyImportant)
                )
                .map((m) => (
                  <div
                    key={m.id}
                    className="rounded-3xl border border-[#EAE5DB] bg-white p-5 shadow-2xs space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F05A28]/15 text-xs font-black text-[#F05A28]">
                          {String(m.order).padStart(2, "0")}
                        </span>
                        <div>
                          <h3 className="text-sm font-extrabold text-[#121316]">
                            {m.technology}
                          </h3>
                          <p className="text-[11px] text-neutral-500">
                            {pasanteDept}
                          </p>
                        </div>
                      </div>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                        Actualizado
                      </span>
                    </div>

                    <p className="text-xs text-neutral-700 leading-relaxed">
                      {m.overview}
                    </p>

                    {m.whyImportant && (
                      <div className="rounded-xl bg-[#FAF7F2] border border-[#EAE5DB] p-2.5 text-[11px] text-neutral-700">
                        <strong className="text-[#121316]">Por qué: </strong>
                        {m.whyImportant}
                      </div>
                    )}

                    {m.customDocuments && m.customDocuments.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                          Documentos requeridos ({m.customDocuments.length})
                        </p>
                        {m.customDocuments.map((doc) => (
                          <div
                            key={doc.id}
                            className="rounded-xl border border-orange-200/70 bg-orange-50/50 p-2.5 text-[11px]"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-[#121316]">
                                {doc.title}
                              </span>
                              <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-[#F05A28] border border-orange-200">
                                {doc.docType}
                              </span>
                            </div>
                            <p className="text-neutral-600 mt-0.5">
                              <strong>Dónde:</strong> {doc.uploadWhere}
                            </p>
                            <p className="text-neutral-600">
                              <strong>Por qué:</strong> {doc.why}
                            </p>
                            {doc.fileName && (
                              <p className="text-emerald-700 font-semibold mt-0.5">
                                Archivo adjunto: {doc.fileName}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="rounded-xl bg-[#18191E] text-white p-3 text-[11px] space-y-1">
                      <p className="font-bold text-[#F05A28]">
                        Reto a seguir: {m.practiceTitle}
                      </p>
                      <p className="text-neutral-300">{m.practiceDescription}</p>
                    </div>
                  </div>
                ))}
            </div>
          </section>
        )}

      {/* Tabla resumen curricular del programa */}
      <section className="no-print rounded-3xl border border-neutral-200 bg-white overflow-hidden">
        <div className="border-b border-neutral-100 px-6 py-4">
          <h2 className="text-base font-bold text-neutral-900">
            Plan curricular y criterios de avance
          </h2>
          <p className="text-xs text-neutral-500">
            Resumen oficial de tecnologías, aprendizaje esperado y formato sugerido.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-neutral-200 bg-neutral-50/70 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
              <tr>
                <th className="px-6 py-3.5">Tecnología</th>
                <th className="px-6 py-3.5">Qué debe aprender el pasante</th>
                <th className="px-6 py-3.5">Formato sugerido</th>
                <th className="px-6 py-3.5 text-right">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {mergedModules.map((mod) => {
                const st = getModuleStatus(mod.id);
                return (
                  <tr key={mod.id} className="bg-white hover:bg-neutral-50/50">
                    <td className="px-6 py-4 font-bold text-neutral-900 whitespace-nowrap">
                      <span className="inline-flex items-center gap-2">
                        <span className="text-xs font-mono text-neutral-400">
                          0{mod.order}
                        </span>
                        {mod.technology}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-neutral-600">
                      {mod.whatInternLearns}
                    </td>
                    <td className="px-6 py-4 text-neutral-600">
                      {mod.suggestedFormat}
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      {st === "locked" ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-xs font-semibold text-neutral-500">
                          <MaterialIcon name="lock" size={14} />
                          Bloqueado
                        </span>
                      ) : (
                        <Link
                          href={`/dashboard/modulos/${mod.slug}`}
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                            st === "completed"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              : "border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100"
                          }`}
                        >
                          <MaterialIcon
                            name={st === "completed" ? "check_circle" : "play_circle"}
                            size={14}
                            filled={st === "completed"}
                          />
                          {st === "completed" ? "Completado" : "Disponible"}
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
