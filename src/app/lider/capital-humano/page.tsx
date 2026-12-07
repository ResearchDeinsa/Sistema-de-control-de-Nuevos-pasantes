"use client";

import React from "react";
import { useLiderSession } from "@/src/components/lider/LiderShell";
import { CapitalHumanoPanel } from "@/src/components/shared/CapitalHumanoPanel";

export default function LiderCapitalHumanoPage() {
  const { sessionEmail, sessionRole, leaderRecord } = useLiderSession();

  return (
    <CapitalHumanoPanel
      userEmail={sessionEmail}
      userName={
        sessionRole === "superadmin"
          ? "Super Admin"
          : leaderRecord?.name || "Líder Capital Humano"
      }
      canConfigureControl={true}
    />
  );
}
