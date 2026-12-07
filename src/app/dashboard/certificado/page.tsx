"use client";

import React from "react";
import { CertificateCard } from "@/src/components/dashboard/CertificateCard";
import { useDashboard } from "@/src/components/dashboard/DashboardProvider";

export default function CertificadoFinalPage() {
  const {
    profile,
    progress,
    completedCount,
    totalModules,
    allModulesCompleted,
    certificateId,
  } = useDashboard();

  return (
    <div className="pb-10">
      <CertificateCard
        profile={profile}
        certificateId={certificateId}
        completedCount={completedCount}
        totalModules={totalModules}
        allModulesCompleted={allModulesCompleted}
        completedAllAt={progress.completedAllAt}
      />
    </div>
  );
}
