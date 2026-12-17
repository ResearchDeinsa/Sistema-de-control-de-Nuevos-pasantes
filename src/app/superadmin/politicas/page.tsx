"use client";

import React from "react";
import { PolicyDocumentsWorkspace } from "@/src/components/shared/PolicyDocumentsWorkspace";

export default function SuperAdminPoliticasPage() {
  return (
    <PolicyDocumentsWorkspace
      userEmail="superadmin@gmail.com"
      userName="Super Admin"
      canManage={true}
    />
  );
}
