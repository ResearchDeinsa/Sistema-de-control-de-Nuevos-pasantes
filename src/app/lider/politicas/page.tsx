"use client";

import React from "react";
import { useLiderSession } from "@/src/components/lider/LiderShell";
import { PolicyDocumentsWorkspace } from "@/src/components/shared/PolicyDocumentsWorkspace";

export default function LiderPoliticasPage() {
  const { sessionEmail, sessionRole, leaderRecord } = useLiderSession();

  return (
    <PolicyDocumentsWorkspace
      userEmail={sessionEmail}
      userName={
        sessionRole === "superadmin"
          ? "Super Admin"
          : leaderRecord?.name || "Líder"
      }
      canManage={true}
    />
  );
}
