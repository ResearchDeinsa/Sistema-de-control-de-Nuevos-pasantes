"use client";

import React, { useEffect, useMemo, useState } from "react";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import { useLiderSession } from "@/src/components/lider/LiderShell";
import {
  AdminStateService,
  type PasanteUser,
} from "@/src/services/adminStateService";

export default function LiderCertificadosPage() {
  const { leaderDept, sessionRole, isAllDepartments } = useLiderSession();
  const [pasantes, setPasantes] = useState<PasanteUser[]>([]);
  const [search, setSearch] = useState("");
  const [scope, setScope] = useState<"departamento" | "todos">("departamento");
  const [previewPasante, setPreviewPasante] = useState<PasanteUser | null>(null);

  useEffect(() => {
    const sync = () => {
      setPasantes(AdminStateService.getPasantes());
    };
    sync();
    return AdminStateService.subscribeLiveState(sync, 2000);
  }, []);

  const scopedPasantes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pasantes.filter((p) => {
      const matchesDept =
        scope === "todos" ||
        sessionRole === "superadmin" ||
        isAllDepartments ||
        p.department === leaderDept;
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q);
      return matchesDept && matchesQuery;
    });
  }, [isAllDepartments, leaderDept, pasantes, scope, search, sessionRole]);

  const certifiedPasantes = scopedPasantes.filter((p) => p.modulesCompleted >= 8);
  const inProgressPasantes = scopedPasantes.filter((p) => p.modulesCompleted < 8);

  const getCertificateCode = (p: PasanteUser) =>
    `DG-LAP-2026-${p.id.replace(/[^a-zA-Z0-9]/g, "").slice(-6).toUpperCase()}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E5DDD5] pb-5 md:flex-row md:items-end">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#FF5400]">
            VALIDACIÓN DE EGRESO · {leaderDept}
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#111827]">
            Certificados de Finalización (8 / 8 Módulos)
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Revisa en vivo qué pasantes ya completaron los 8 módulos técnicos y cuentan con su certificado oficial emitido.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-full border border-[#E5DDD5] bg-white p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setScope("departamento")}
              className={`rounded-full px-3.5 py-1.5 transition cursor-pointer ${
                scope === "departamento"
                  ? "bg-[#111827] text-white"
                  : "text-[#6B7280] hover:text-[#111827]"
              }`}
            >
              Mi departamento
            </button>
            <button
              type="button"
              onClick={() => setScope("todos")}
              className={`rounded-full px-3.5 py-1.5 transition cursor-pointer ${
                scope === "todos"
                  ? "bg-[#111827] text-white"
                  : "text-[#6B7280] hover:text-[#111827]"
              }`}
            >
              Todos
            </button>
          </div>
        </div>
      </div>

      {/* Métricas */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-3xl border border-[#E5DDD5] bg-white p-5 shadow-xs">
          <p className="text-xs font-bold text-[#6B7280]">Con certificado emitido</p>
          <p className="mt-2 text-3xl font-black text-emerald-600">
            {certifiedPasantes.length}
          </p>
          <p className="mt-1 text-[11px] font-semibold text-emerald-700">
            8 de 8 módulos aprobados
          </p>
        </div>
        <div className="rounded-3xl border border-[#E5DDD5] bg-white p-5 shadow-xs">
          <p className="text-xs font-bold text-[#6B7280]">En formación</p>
          <p className="mt-2 text-3xl font-black text-[#111827]">
            {inProgressPasantes.length}
          </p>
          <p className="mt-1 text-[11px] font-semibold text-[#6B7280]">
            Pendientes de completar ruta
          </p>
        </div>
        <div className="rounded-3xl bg-[#111827] p-5 text-white shadow-xs">
          <p className="text-xs font-bold text-white/75">Tasa de certificación</p>
          <p className="mt-2 text-3xl font-black text-[#FF5400]">
            {scopedPasantes.length > 0
              ? Math.round((certifiedPasantes.length / scopedPasantes.length) * 100)
              : 0}
            %
          </p>
          <p className="mt-1 text-[11px] text-white/75">
            Sobre {scopedPasantes.length} pasantes evaluados
          </p>
        </div>
      </div>

      {/* Buscador */}
      <div className="relative max-w-md">
        <MaterialIcon
          name="search"
          size={16}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]"
        />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar pasante por nombre, correo o departamento..."
          className="w-full rounded-2xl border border-[#E5DDD5] bg-white py-2.5 pl-10 pr-4 text-xs font-medium outline-none focus:border-[#FF5400]"
        />
      </div>

      {/* Pasantes Certificados */}
      <section className="rounded-3xl border border-[#E5DDD5] bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MaterialIcon name="workspace_premium" size={20} className="text-emerald-600" />
            <h2 className="text-base font-extrabold text-[#111827]">
              Pasantes que ya tienen Certificado de Finalización ({certifiedPasantes.length})
            </h2>
          </div>
        </div>

        {certifiedPasantes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D6CFC7] bg-[#FAF8F5] p-8 text-center">
            <p className="text-sm font-bold text-[#111827]">
              Ningún pasante ha completado los 8 módulos todavía.
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">
              Cuando un pasante complete el 100% de su ruta técnica, su certificado oficial aparecerá aquí automáticamente para revisión del supervisor.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {certifiedPasantes.map((p) => (
              <div
                key={p.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                      <MaterialIcon name="verified" size={12} />
                      Certificado emitido · 8/8
                    </span>
                    <h3 className="mt-2 text-base font-extrabold text-[#111827]">
                      {p.name}
                    </h3>
                    <p className="text-xs text-[#6B7280]">{p.email}</p>
                    <p className="mt-1 text-xs font-semibold text-[#111827]">
                      Departamento: {p.department}
                    </p>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-right">
                    <p className="text-[10px] font-bold uppercase text-[#6B7280]">
                      ID Certificado
                    </p>
                    <p className="font-mono text-xs font-extrabold text-[#111827]">
                      {getCertificateCode(p)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-emerald-200/70 pt-3">
                  <span className="text-xs font-semibold text-emerald-800">
                    Insignias: {p.badgesCount}/8 · {p.points} pts
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewPasante(p)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#111827] px-4 py-1.5 text-xs font-bold text-white hover:bg-black cursor-pointer"
                  >
                    <MaterialIcon name="visibility" size={14} />
                    Ver certificado
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Pasantes en progreso */}
      <section className="rounded-3xl border border-[#E5DDD5] bg-white p-6 shadow-xs space-y-4">
        <h2 className="text-base font-extrabold text-[#111827]">
          Pasantes en curso hacia certificación ({inProgressPasantes.length})
        </h2>
        {inProgressPasantes.length === 0 ? (
          <p className="text-xs text-[#6B7280]">No hay pasantes en progreso en este filtro.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E5DDD5] bg-[#FAF8F5] text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">
                <tr>
                  <th className="py-3 px-4">Pasante</th>
                  <th className="py-3 px-3">Departamento</th>
                  <th className="py-3 px-3">Módulos aprobados</th>
                  <th className="py-3 px-3">Avance</th>
                  <th className="py-3 px-4 text-right">Estado certificado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DDD5]">
                {inProgressPasantes.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-4">
                      <p className="font-bold text-[#111827]">{p.name}</p>
                      <p className="text-[11px] text-[#6B7280]">{p.email}</p>
                    </td>
                    <td className="py-3 px-3 font-semibold text-[#111827]">
                      {p.department}
                    </td>
                    <td className="py-3 px-3 font-bold text-[#111827]">
                      {p.modulesCompleted} / 8
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#EFEAE2]">
                          <div
                            className="h-full rounded-full bg-[#FF5400]"
                            style={{ width: `${p.overallPercent}%` }}
                          />
                        </div>
                        <span className="font-bold">{p.overallPercent}%</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-800">
                        Pendiente ({8 - p.modulesCompleted} módulos restantes)
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Modal vista previa certificado */}
      {previewPasante && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-3xl border-4 border-[#F05A28] bg-[#FAF7F2] p-8 text-[#121316] shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-[#E5DDD5] pb-4">
              <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-[#F05A28]">
                DEINSA GLOBAL · LEADERSHIP ACCELERATION PROGRAM
              </span>
              <button
                type="button"
                onClick={() => setPreviewPasante(null)}
                className="rounded-full border border-[#E5DDD5] bg-white px-3 py-1 text-xs font-bold hover:bg-neutral-100 cursor-pointer"
              >
                Cerrar
              </button>
            </div>

            <div className="text-center space-y-3 py-2">
              <MaterialIcon
                name="workspace_premium"
                size={48}
                className="mx-auto text-[#F05A28]"
              />
              <p className="text-xs font-bold uppercase tracking-widest text-[#6B7280]">
                Certificado Oficial de Finalización Técnica
              </p>
              <h2 className="text-3xl font-black text-[#111827]">
                {previewPasante.name}
              </h2>
              <p className="text-sm text-[#4B5563]">
                Completó exitosamente los <strong>8 / 8 módulos técnicos</strong> del programa R&amp;D en el departamento de{" "}
                <strong>{previewPasante.department}</strong>.
              </p>
              <div className="mx-auto inline-block rounded-2xl border border-[#E5DDD5] bg-white px-5 py-2 font-mono text-xs font-bold text-[#111827]">
                ID VERIFICADO: {getCertificateCode(previewPasante)}
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#E5DDD5] pt-4">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F05A28] px-5 py-2 text-xs font-bold text-white hover:bg-[#e64a00] cursor-pointer"
              >
                <MaterialIcon name="print" size={14} />
                Imprimir / Guardar PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
