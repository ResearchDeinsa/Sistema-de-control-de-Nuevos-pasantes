"use client";

import React from "react";
import { TrelloBoardView } from "@/src/components/dashboard/TrelloBoardView";
import { useLiderSession } from "@/src/components/lider/LiderShell";

export default function LiderProyectosTrelloPage() {
  const { leaderDept } = useLiderSession();

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-2 border-b border-[#E5DDD5] pb-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#FF5400]">
            GESTIÓN ÁGIL DE PROYECTOS · {leaderDept}
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#111827]">
            TableroLab · Proyectos R&amp;D
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Supervisa el progreso de tareas, tarjetas en curso y asignaciones de pasantes desde el panel de Supervisor.
          </p>
        </div>
      </div>

      <TrelloBoardView />
    </div>
  );
}
