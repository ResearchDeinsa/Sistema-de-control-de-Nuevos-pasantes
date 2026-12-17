"use client";

import React, { useEffect, useState } from "react";
import { useDashboard } from "@/src/components/dashboard/DashboardProvider";
import { RealTimeAgendaWorkspace } from "@/src/components/shared/RealTimeAgendaWorkspace";
import { AdminStateService } from "@/src/services/adminStateService";
import { getFullName } from "@/src/services/profileService";

export default function PasanteAgendaPage() {
  const { profile, isSuperAdminPreview } = useDashboard();
  const [pasanteInfo, setPasanteInfo] = useState<{
    email: string;
    name: string;
    department: string;
  }>({
    email: profile.email,
    name: getFullName(profile),
    department: profile.department || "Research and Developer",
  });

  useEffect(() => {
    const sync = () => {
      const list = AdminStateService.getPasantes();
      const currEmail =
        (typeof window !== "undefined" &&
          window.localStorage.getItem("deinsa_lap_current_user_email")) ||
        profile.email;

      const found = list.find(
        (p) => p.email.toLowerCase() === currEmail?.toLowerCase()
      );

      setPasanteInfo({
        email: found?.email || currEmail || profile.email,
        name: found?.name || getFullName(profile),
        department:
          found?.department && found.department !== "Sin asignar"
            ? found.department
            : profile.department || "Research and Developer",
      });
    };

    const timer = window.setTimeout(sync, 0);
    const unsub = AdminStateService.subscribeLiveState(sync, 1800);
    return () => {
      window.clearTimeout(timer);
      unsub();
    };
  }, [profile]);

  return (
    <RealTimeAgendaWorkspace
      mode={isSuperAdminPreview ? "superadmin" : "pasante"}
      userEmail={pasanteInfo.email}
      userName={pasanteInfo.name}
      userDepartment={pasanteInfo.department}
      canSwitchDepartment={isSuperAdminPreview}
    />
  );
}
