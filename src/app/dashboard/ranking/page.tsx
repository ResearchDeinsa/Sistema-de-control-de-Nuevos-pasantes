"use client";

import React, { useEffect, useState } from "react";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import {
  AdminStateService,
  PasanteUser,
} from "@/src/services/adminStateService";
import { useDashboard } from "@/src/components/dashboard/DashboardProvider";

export default function PasanteRankingPage() {
  const { profile } = useDashboard();
  const [pasantes, setPasantes] = useState<PasanteUser[]>([]);
  const [currentPasante, setCurrentPasante] = useState<PasanteUser | null>(null);
  const [period, setPeriod] = useState<"Semanal" | "Mensual" | "Histórico">(
    "Semanal"
  );

  useEffect(() => {
    const sync = () => {
      const list = AdminStateService.getPasantes().filter(
        (p) => p.status === "activo" && p.department !== "Sin asignar"
      );
      setPasantes(list);
      setCurrentPasante(AdminStateService.getCurrentPasante(profile.email));
    };
    sync();
    return AdminStateService.subscribeLiveState(sync, 2500);
  }, [profile.email]);

  const sorted = [...pasantes].sort((a, b) => b.points - a.points);
  const first = sorted[0];
  const second = sorted[1];
  const third = sorted[2];
  const myIndex = currentPasante
    ? sorted.findIndex((p) => p.id === currentPasante.id)
    : -1;
  const myPoints = myIndex !== -1 ? sorted[myIndex].points : 0;
  const pointsAbove =
    myIndex > 0 ? Math.max(0, sorted[myIndex - 1].points - myPoints) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
            MI ESPACIO · DATOS EN VIVO
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#121316] tracking-tight">
            Ranking y logros
          </h1>
        </div>

        <div className="flex items-center gap-1 rounded-2xl bg-[#EBE6DC] p-1 border border-[#DDD6C9]">
          {(["Semanal", "Mensual", "Histórico"] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                period === p
                  ? "bg-[#121316] text-white shadow-xs"
                  : "text-[#6C707A] hover:text-[#121316]"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-3xl border border-[#EAE5DB] bg-white p-10 text-center space-y-2 shadow-2xs">
          <MaterialIcon name="workspace_premium" size={32} className="text-neutral-300 mx-auto" />
          <p className="text-sm font-extrabold text-[#121316]">
            Aún no hay pasantes activos en el ranking
          </p>
          <p className="text-xs text-neutral-500">
            Cuando el supervisor asigne pasantes a sus departamentos, sus puntajes en vivo aparecerán aquí.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 rounded-3xl bg-[#121316] text-white p-6 sm:p-7 shadow-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base font-black">Podio · {period}</h2>
                  <span className="text-xs text-neutral-400">
                    Pasantes activos ({sorted.length})
                  </span>
                </div>

                <div className="flex items-end justify-center gap-3 sm:gap-6 pt-6 pb-2">
                  {second && (
                    <div className="flex flex-col items-center">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-xs font-black text-black mb-2 shadow-md">
                        {second.name.charAt(0).toUpperCase()}
                      </div>
                      <p className="text-xs font-bold truncate max-w-[90px]">
                        {second.name}
                      </p>
                      <p className="text-[11px] text-neutral-400">
                        {second.points} pts
                      </p>
                      <div className="w-20 sm:w-24 h-24 rounded-t-2xl bg-neutral-800 flex items-center justify-center text-2xl font-black text-neutral-400 mt-2">
                        2
                      </div>
                    </div>
                  )}

                  {first && (
                    <div className="flex flex-col items-center">
                      <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-[#F05A28] text-sm font-black text-white mb-2 shadow-lg">
                        {first.name.charAt(0).toUpperCase()}
                      </div>
                      <p className="text-xs font-extrabold text-white truncate max-w-[100px]">
                        {first.name}
                      </p>
                      <p className="text-[11px] text-orange-400 font-bold">
                        {first.points} pts
                      </p>
                      <div className="w-24 sm:w-28 h-32 rounded-t-2xl bg-[#F05A28] flex items-center justify-center text-3xl font-black text-white mt-2 shadow-lg shadow-[#F05A28]/25">
                        1
                      </div>
                    </div>
                  )}

                  {third && (
                    <div className="flex flex-col items-center">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-xs font-black text-black mb-2 shadow-md">
                        {third.name.charAt(0).toUpperCase()}
                      </div>
                      <p className="text-xs font-bold truncate max-w-[90px]">
                        {third.name}
                      </p>
                      <p className="text-[11px] text-neutral-400">
                        {third.points} pts
                      </p>
                      <div className="w-20 sm:w-24 h-16 rounded-t-2xl bg-neutral-800 flex items-center justify-center text-2xl font-black text-neutral-400 mt-2">
                        3
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-3xl bg-[#F05A28] text-white p-6 sm:p-7 shadow-lg shadow-[#F05A28]/25 flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-white/90">
                  TU POSICIÓN REAL
                </span>
                <p className="text-5xl font-black text-white mt-1">
                  {myIndex !== -1 ? `#${myIndex + 1}` : "—"}
                </p>
                <p className="text-xs font-bold text-white/90 mt-1">
                  {myIndex !== -1
                    ? `${myPoints} puntos${
                        myIndex > 0
                          ? ` · te faltan ${pointsAbove} para subir`
                          : " · Estás en primer lugar"
                      }`
                    : "Aún sin clasificación activa"}
                </p>
              </div>

              <div className="rounded-2xl bg-black/15 p-4 mt-6 border border-white/10 text-xs">
                <p className="font-bold text-white mb-1">Cómo sumar puntos</p>
                <p className="text-white/80 leading-relaxed text-[11px]">
                  Completa módulos de tu departamento y entrega las tareas del Tasklist asignadas por tu supervisor.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-[#EAE5DB] bg-white p-6 shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF7F2] border-b border-[#EAE5DB] text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                  <tr>
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">Pasante</th>
                    <th className="py-2.5 px-2">Departamento</th>
                    <th className="py-2.5 px-2">Módulos</th>
                    <th className="py-2.5 px-3 text-right">Puntos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE5DB]">
                  {sorted.map((p, idx) => {
                    const isCurrent = currentPasante?.id === p.id;
                    return (
                      <tr
                        key={p.id}
                        className={`hover:bg-[#FAF7F2] ${
                          isCurrent ? "bg-orange-50/70 font-bold" : ""
                        }`}
                      >
                        <td className="py-3 px-3 font-bold text-neutral-500">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-3 font-bold text-[#121316]">
                          {p.name}
                        </td>
                        <td className="py-3 px-2 text-neutral-600">
                          {p.department}
                        </td>
                        <td className="py-3 px-2 text-neutral-600">
                          {p.modulesCompleted}/{p.totalModules}
                        </td>
                        <td className="py-3 px-3 text-right font-black text-[#F05A28]">
                          {p.points}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
