"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import {
  AdminStateService,
  type LeaderUser,
  type PasanteUser,
} from "@/src/services/adminStateService";
import { ONBOARDING_MODULES } from "@/src/services/onboardingModules";

export default function SuperAdminOverviewPage() {
  const [pasantes, setPasantes] = useState<PasanteUser[]>([]);
  const [leaders, setLeaders] = useState<LeaderUser[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const sync = () => {
      setPasantes(AdminStateService.getPasantes());
      setLeaders(AdminStateService.getLeaders());
      setDepartments(AdminStateService.getDepartments());
    };
    sync();
    return AdminStateService.subscribeLiveState(sync, 2000);
  }, []);

  const activePasantes = useMemo(
    () => pasantes.filter((p) => p.status === "activo"),
    [pasantes],
  );
  const pendingPasantes = useMemo(
    () => pasantes.filter((p) => p.status === "pendiente_departamento"),
    [pasantes],
  );
  const pendingLeaders = useMemo(
    () =>
      leaders.filter(
        (l) =>
          l.status === "bloqueado" || !l.sector || l.sector === "Sin asignar",
      ),
    [leaders],
  );

  const avgPercent = useMemo(() => {
    if (pasantes.length === 0) return 0;
    return Math.round(
      pasantes.reduce((acc, p) => acc + p.overallPercent, 0) / pasantes.length,
    );
  }, [pasantes]);

  const moduleApprovalRates = useMemo(() => {
    return ONBOARDING_MODULES.map((mod, idx) => {
      const code = String(mod.order).padStart(2, "0");
      if (pasantes.length === 0) {
        return { code, name: mod.shortTitle, rate: 0 };
      }
      const approved = pasantes.filter((p) => {
        const routeItem = p.moduleRoute[idx];
        return routeItem?.status === "Aprobado";
      }).length;
      return {
        code,
        name: mod.shortTitle,
        rate: Math.round((approved / pasantes.length) * 100),
      };
    });
  }, [pasantes]);

  const attentionList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return pasantes.filter((p) => {
      const needsAttn =
        p.status === "pendiente_departamento" || p.status === "bloqueado";
      if (!needsAttn) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q)
      );
    });
  }, [pasantes, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
            CENTRO DE CONTROL · DATOS EN VIVO
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#121316] tracking-tight">
            Resumen global de la plataforma
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px]">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
              <MaterialIcon name="search" size={16} />
            </span>
            <input
              type="text"
              placeholder="Buscar pasante o departamento..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-2xl border border-[#E5DFD5] bg-white py-2 pl-9 pr-4 text-xs text-[#121316] placeholder:text-neutral-400 outline-none transition-all focus:border-[#F05A28] focus:ring-4 focus:ring-[#F05A28]/15 shadow-2xs"
            />
          </div>

          <Link
            href="/superadmin/pasantes"
            className="flex items-center gap-1.5 rounded-2xl bg-[#121316] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-neutral-800 transition-colors"
          >
            <MaterialIcon name="groups" size={14} />
            <span>Ir al CRUD de Personas</span>
          </Link>
        </div>
      </div>

      {/* 4 Tarjetas de Métricas Reales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-3xl border border-[#EAE5DB] bg-white p-5 shadow-2xs">
          <p className="text-xs font-bold text-neutral-500">Pasantes registrados</p>
          <p className="mt-2 text-4xl font-black text-[#121316]">{pasantes.length}</p>
          <p className="mt-1 text-xs font-extrabold text-emerald-600">
            {activePasantes.length} activos · {pendingPasantes.length} sin sector
          </p>
        </div>

        <div className="rounded-3xl border border-[#EAE5DB] bg-white p-5 shadow-2xs">
          <p className="text-xs font-bold text-neutral-500">Avance promedio</p>
          <p className="mt-2 text-4xl font-black text-[#121316]">{avgPercent}%</p>
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#EBE6DC]">
            <div
              className="h-full rounded-full bg-[#F05A28] transition-all"
              style={{ width: `${avgPercent}%` }}
            />
          </div>
        </div>

        <div className="rounded-3xl border border-[#EAE5DB] bg-white p-5 shadow-2xs">
          <p className="text-xs font-bold text-neutral-500">Supervisores / Líderes</p>
          <p className="mt-2 text-4xl font-black text-[#121316]">{leaders.length}</p>
          <p className="mt-1 text-xs font-semibold text-neutral-500">
            {pendingLeaders.length} pendientes de aprobación
          </p>
        </div>

        <div className="rounded-3xl bg-[#F05A28] p-5 text-white shadow-md shadow-[#F05A28]/25">
          <p className="text-xs font-bold text-white/90">Departamentos activos</p>
          <p className="mt-2 text-4xl font-black text-white">{departments.length}</p>
          <p className="mt-1 text-xs font-semibold text-white/90">
            Gestionados por Super Admin
          </p>
        </div>
      </div>

      {/* Fila Media */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-3xl border border-[#EAE5DB] bg-white p-6 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-extrabold text-[#121316]">
              Aprobación real por módulo
            </h2>
            <span className="text-xs text-neutral-400 font-medium">
              % de pasantes que aprobaron cada módulo
            </span>
          </div>

          <div className="space-y-3">
            {moduleApprovalRates.map((mod) => (
              <div key={mod.code} className="flex items-center gap-3">
                <span className="w-40 shrink-0 text-xs font-bold text-[#121316] truncate">
                  {mod.code} · {mod.name}
                </span>
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-[#EBE6DC]">
                  <div
                    className="h-full rounded-full bg-[#F05A28] transition-all duration-500"
                    style={{ width: `${mod.rate}%` }}
                  />
                </div>
                <span className="w-10 text-right text-xs font-bold text-neutral-700">
                  {mod.rate}%
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-3xl border border-[#EAE5DB] bg-white p-6 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-extrabold text-[#121316]">
                Supervisores y Departamentos
              </h2>
              <Link
                href="/superadmin/lideres"
                className="text-xs font-bold text-[#F05A28] hover:underline"
              >
                Gestionar →
              </Link>
            </div>

            <div className="space-y-2.5">
              {leaders.length === 0 ? (
                <p className="text-xs text-neutral-500">
                  No hay supervisores registrados todavía.
                </p>
              ) : (
                leaders.map((l) => (
                  <div
                    key={l.id}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2] px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[#121316] truncate">{l.name}</p>
                      <p className="text-[11px] text-neutral-500 truncate">{l.email}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        l.status === "activo" && l.sector !== "Sin asignar"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {l.status === "activo" && l.sector !== "Sin asignar"
                        ? l.sector
                        : "Pendiente"}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="pt-5 border-t border-[#EAE5DB] mt-4">
            <Link
              href="/superadmin/lideres"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F05A28] hover:text-[#E04D1B] transition-colors"
            >
              <span>Aprobar líderes y asignar departamentos</span>
              <MaterialIcon name="arrow_forward" size={14} />
            </Link>
          </div>
        </div>
      </div>

      {/* Fila Inferior: Personas Pendientes / Bloqueadas */}
      <div className="rounded-3xl border border-[#EAE5DB] bg-white p-6 shadow-2xs">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-extrabold text-[#121316]">
            Personas pendientes de departamento o bloqueadas ({attentionList.length})
          </h2>
          <Link
            href="/superadmin/pasantes"
            className="text-xs font-bold text-[#F05A28] hover:underline"
          >
            Abrir CRUD completo →
          </Link>
        </div>

        {attentionList.length === 0 ? (
          <p className="text-xs text-neutral-500">
            No hay pasantes bloqueados o esperando asignación en este momento.
          </p>
        ) : (
          <div className="divide-y divide-[#EAE5DB]">
            {attentionList.map((intern) => (
              <div
                key={intern.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div>
                  <p className="text-sm font-bold text-[#121316]">{intern.name}</p>
                  <p className="text-xs text-neutral-500">
                    {intern.email} · {intern.department}
                  </p>
                </div>
                <span className="rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold text-amber-800">
                  {intern.status === "bloqueado"
                    ? "Bloqueado"
                    : "Esperando departamento"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
