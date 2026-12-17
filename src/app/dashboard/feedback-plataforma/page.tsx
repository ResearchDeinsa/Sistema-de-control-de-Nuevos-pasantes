"use client";

import React, { useEffect, useState } from "react";
import { useDashboard } from "@/src/components/dashboard/DashboardProvider";
import { PlatformFeedbackWorkspace } from "@/src/components/shared/PlatformFeedbackWorkspace";
import { AdminStateService } from "@/src/services/adminStateService";
import { getFullName } from "@/src/services/profileService";

export default function PasanteFeedbackPlataformaPage() {
  const { profile } = useDashboard();
  const [info, setInfo] = useState({
    email: profile.email,
    name: getFullName(profile),
    department: profile.department || "Sin asignar",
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
      setInfo({
        email: found?.email || currEmail || profile.email,
        name: found?.name || getFullName(profile),
        department:
          found?.department && found.department !== "Sin asignar"
            ? found.department
            : profile.department || "Sin asignar",
      });
    };
    const t = window.setTimeout(sync, 0);
    const unsub = AdminStateService.subscribeLiveState(sync, 2500);
    return () => {
      window.clearTimeout(t);
      unsub();
    };
  }, [profile]);

  return (
    <PlatformFeedbackWorkspace
      userEmail={info.email}
      userName={info.name}
      userRole="pasante"
      department={info.department}
    />
  );
}
