"use client";

import React from "react";
import { useLiderSession } from "@/src/components/lider/LiderShell";
import { AttendanceCheckInPanel } from "@/src/components/shared/AttendanceCheckInPanel";

export default function LiderAsistenciaPage() {
  const { sessionEmail, sessionRole, leaderDept, leaderRecord } =
    useLiderSession();

  return (
    <AttendanceCheckInPanel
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
