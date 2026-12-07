"use client";

import React from "react";
import { useLiderSession } from "@/src/components/lider/LiderShell";
import { AbsencesAndMailboxPanel } from "@/src/components/shared/AbsencesAndMailboxPanel";

export default function LiderAusenciasPage() {
  const { sessionEmail, sessionRole, leaderDept, leaderRecord } =
    useLiderSession();

  return (
    <AbsencesAndMailboxPanel
      userEmail={sessionEmail}
      userName={
        sessionRole === "superadmin"
          ? "Super Admin"
          : leaderRecord?.name || "Supervisor"
      }
      userRole={sessionRole}
      userDepartment={leaderDept}
    />
  );
}
