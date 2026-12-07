"use client";

import React from "react";
import { useLiderSession } from "@/src/components/lider/LiderShell";
import { RealTimeAgendaWorkspace } from "@/src/components/shared/RealTimeAgendaWorkspace";

export default function LiderAgendaPage() {
  const { sessionEmail, sessionRole, leaderDept, leaderRecord, isAllDepartments } =
    useLiderSession();

  return (
    <RealTimeAgendaWorkspace
      mode={sessionRole === "superadmin" ? "superadmin" : "lider"}
      userEmail={sessionEmail}
      userName={
        sessionRole === "superadmin"
          ? "Super Admin"
          : leaderRecord?.name || "Supervisor"
      }
      userDepartment={isAllDepartments ? "Todos" : leaderDept}
      canSwitchDepartment={sessionRole === "superadmin" || isAllDepartments}
    />
  );
}
