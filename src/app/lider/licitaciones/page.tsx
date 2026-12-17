"use client";

import React from "react";
import { useLiderSession } from "@/src/components/lider/LiderShell";
import { LicitacionesWorkspace } from "@/src/components/shared/LicitacionesWorkspace";

export default function LiderLicitacionesPage() {
  const { sessionEmail, sessionRole, leaderRecord } = useLiderSession();

  return (
    <LicitacionesWorkspace
      userEmail={sessionEmail}
      userName={
        sessionRole === "superadmin"
          ? "Super Admin"
          : leaderRecord?.name || "Líder Relaciones Corporativas"
      }
      userRole={sessionRole}
    />
  );
}
