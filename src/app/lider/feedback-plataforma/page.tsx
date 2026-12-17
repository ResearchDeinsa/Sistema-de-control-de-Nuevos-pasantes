"use client";

import React from "react";
import { useLiderSession } from "@/src/components/lider/LiderShell";
import { PlatformFeedbackWorkspace } from "@/src/components/shared/PlatformFeedbackWorkspace";

export default function LiderFeedbackPlataformaPage() {
  const { sessionEmail, sessionRole, leaderDept, leaderRecord } =
    useLiderSession();

  return (
    <PlatformFeedbackWorkspace
      userEmail={sessionEmail}
      userName={
        sessionRole === "superadmin"
          ? "Super Admin"
          : leaderRecord?.name || "Líder"
      }
      userRole={sessionRole === "superadmin" ? "superadmin" : "lider"}
      department={leaderDept}
    />
  );
}
