import React from "react";
import { redirect } from "next/navigation";
import { LiderShell } from "@/src/components/lider/LiderShell";
import { getAdminSession } from "@/src/lib/auth/adminSession";

export const metadata = {
  title: "Líder de Sector · Seguimiento y Asignación | Deinsa Global",
  description: "Panel de control y gestión de pasantes para líderes de sector",
};

export default async function LiderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAdminSession();
  if (!session || (session.role !== "lider" && session.role !== "superadmin")) {
    redirect("/portal-acceso");
  }

  return (
    <LiderShell sessionEmail={session.email} sessionRole={session.role}>
      {children}
    </LiderShell>
  );
}
