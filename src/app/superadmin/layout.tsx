import React from "react";
import { redirect } from "next/navigation";
import { SuperAdminShell } from "@/src/components/superadmin/SuperAdminShell";
import { getAdminSession } from "@/src/lib/auth/adminSession";

export const metadata = {
  title: "Super Admin · Centro de Control | Deinsa Global",
  description: "Panel de administración y control total de onboarding de Deinsa Global",
};

export default async function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAdminSession();
  if (!session || session.role !== "superadmin") {
    redirect("/portal-acceso");
  }

  return (
    <SuperAdminShell sessionEmail={session.email}>
      {children}
    </SuperAdminShell>
  );
}
