"use client";

import React from "react";
import { useLiderSession } from "@/src/components/lider/LiderShell";
import { ControlWheelTab } from "@/src/components/shared/ControlWheelTab";

export default function LiderRuletaPage() {
  const { sessionEmail, sessionRole, leaderRecord } = useLiderSession();

  return (
    <div className="mx-auto max-w-7xl">
      <ControlWheelTab
        userEmail={sessionEmail}
        userName={
          sessionRole === "superadmin"
            ? "Super Admin"
            : leaderRecord?.name || "Líder Capital Humano"
        }
        canConfigureControl={true}
      />
    </div>
  );
}
