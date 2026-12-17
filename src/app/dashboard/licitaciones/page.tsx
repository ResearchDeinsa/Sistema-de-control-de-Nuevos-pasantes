"use client";

import React, { useEffect, useState } from "react";
import { useDashboard } from "@/src/components/dashboard/DashboardProvider";
import { LicitacionesWorkspace } from "@/src/components/shared/LicitacionesWorkspace";
import { AdminStateService } from "@/src/services/adminStateService";
import { getFullName } from "@/src/services/profileService";

export default function PasanteLicitacionesPage() {
  const { profile, isSuperAdminPreview } = useDashboard();
  const [userInfo, setUserInfo] = useState({
    email: profile.email,
    name: getFullName(profile),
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
      setUserInfo({
        email: found?.email || currEmail || profile.email,
        name: found?.name || getFullName(profile),
      });
    };
    const t = window.setTimeout(sync, 0);
    const unsub = AdminStateService.subscribeLiveState(sync, 2000);
    return () => {
      window.clearTimeout(t);
      unsub();
    };
  }, [profile]);

  return (
    <LicitacionesWorkspace
      userEmail={userInfo.email}
      userName={userInfo.name}
      userRole={isSuperAdminPreview ? "superadmin" : "pasante"}
    />
  );
}
