import React, { Suspense } from "react";
import { HistorialWorkspace } from "@/src/components/shared/HistorialWorkspace";

export default function SuperAdminHistorialPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl rounded-3xl border border-[#EAE5DB] bg-white p-8 text-center text-sm font-semibold text-[#6C707A]">
          Cargando historial...
        </div>
      }
    >
      <HistorialWorkspace />
    </Suspense>
  );
}
