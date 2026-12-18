"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import { signOutAdminSession } from "@/src/actions/adminAuth";
import { signOutFirebase } from "@/src/lib/firebase/authService";
import { AdminStateService } from "@/src/services/adminStateService";
import {
  SidebarEdgeToggle,
  useSidebarCollapsed,
} from "@/src/components/shared/SidebarToggle";
import { ControlSessionToast } from "@/src/components/shared/ControlSessionAlert";

interface SuperAdminShellProps {
  children: React.ReactNode;
  sessionEmail?: string;
}

export function SuperAdminShell({
  children,
  sessionEmail = "superadmin@gmail.com",
}: SuperAdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { collapsed: sidebarCollapsed, toggle: toggleSidebar } =
    useSidebarCollapsed();
  const [peopleCount, setPeopleCount] = useState(0);
  const [pendingLeadersCount, setPendingLeadersCount] = useState(0);

  useEffect(() => {
    const sync = () => {
      const pasantes = AdminStateService.getPasantes();
      const leaders = AdminStateService.getLeaders();
      setPeopleCount(pasantes.length + leaders.length);
      setPendingLeadersCount(
        leaders.filter(
          (l) =>
            l.status === "bloqueado" ||
            !l.sector ||
            l.sector === "Sin asignar",
        ).length,
      );
    };
    sync();
    return AdminStateService.subscribeLiveState(sync, 2000);
  }, []);

  const navItems = [
    {
      label: "Resumen global",
      href: "/superadmin",
      icon: "space_dashboard",
      active: pathname === "/superadmin",
      badge: null,
    },
    {
      label: "Personas y Roles (CRUD)",
      href: "/superadmin/pasantes",
      icon: "groups",
      active: pathname.startsWith("/superadmin/pasantes"),
      badge: String(peopleCount),
    },
    {
      label: "Accesos de líderes",
      href: "/superadmin/lideres",
      icon: "manage_accounts",
      active: pathname.startsWith("/superadmin/lideres"),
      badge:
        pendingLeadersCount > 0 ? `${pendingLeadersCount} pend.` : "Sector",
    },
    {
      label: "Historial",
      href: "/superadmin/historial",
      icon: "history",
      active: pathname.startsWith("/superadmin/historial"),
      badge: "En vivo",
    },
    {
      label: "WebChat",
      href: "/superadmin/chat",
      icon: "forum",
      active: pathname.startsWith("/superadmin/chat"),
      badge: "En vivo",
    },
    {
      label: "Privacidad y políticas",
      href: "/superadmin/politicas",
      icon: "policy",
      active: pathname.startsWith("/superadmin/politicas"),
      badge: "Docs",
    },
    {
      label: "Apariencia de la plataforma",
      href: "/apariencia",
      icon: "palette",
      active: false,
      badge: null,
    },
  ];

  async function handleSignOut() {
    await signOutFirebase();
    await signOutAdminSession();
    window.localStorage.removeItem("deinsa_admin_current_user_email");
    window.dispatchEvent(new Event("deinsa_appearance_identity_changed"));
    router.push("/portal-acceso");
    router.refresh();
  }

  const sidebar = (
    <div className="platform-sidebar-content flex h-full flex-col justify-between bg-[#131418] px-4 py-6 text-white select-none">
      <div>
        <Link
          href="/superadmin"
          onClick={() => setMobileMenuOpen(false)}
          className="flex flex-col gap-1 px-2 group"
        >
          <Image
            src="/deinsa logo.svg"
            alt="Deinsa Global"
            width={142}
            height={56}
            className="h-8 w-auto object-contain object-left invert"
            priority
          />
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
              SUPER ADMIN · R&amp;D
            </span>
          </div>
        </Link>

        <div className="mt-8">
          <p className="px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-400">
            Administra
          </p>
          <nav className="mt-2.5 space-y-1" aria-label="Navegación Super Admin">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center justify-between gap-2.5 rounded-2xl px-3.5 py-2.5 text-[13px] font-semibold transition-all duration-150 ${
                  item.active
                    ? "bg-[#F05A28] text-white shadow-md shadow-[#F05A28]/25"
                    : "text-neutral-400 hover:bg-white/[0.07] hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <MaterialIcon
                    name={item.icon}
                    size={18}
                    filled={item.active}
                    className={item.active ? "text-white" : "text-neutral-400"}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge && (
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      item.active
                        ? "bg-black/25 text-white"
                        : "bg-white/10 text-neutral-300"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            ))}
          </nav>
        </div>
      </div>

      {/* Zona Inferior: Cambio rápido de vista SOLO para Super Admin */}
      <div className="space-y-3 pt-6 border-t border-white/10">
        <div className="rounded-2xl border border-white/10 bg-[#1C1E24] p-3 text-xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
            Cambio rápido de vista
          </p>
          <p className="text-[10px] text-neutral-500 mb-2">
            Acceso con todos los permisos activos
          </p>
          <div className="flex gap-1.5">
            <Link
              href="/lider"
              className="flex-1 rounded-xl bg-blue-600/30 border border-blue-500/30 py-1.5 text-center text-[11px] font-bold text-blue-300 hover:bg-blue-600 hover:text-white transition-colors"
            >
              Vista Líder
            </Link>
            <Link
              href="/dashboard"
              className="flex-1 rounded-xl bg-neutral-800 border border-white/10 py-1.5 text-center text-[11px] font-bold text-neutral-300 hover:bg-[#F05A28] hover:text-white transition-colors"
            >
              Vista Pasante
            </Link>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#1C1E24] p-3 shadow-sm">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F05A28] text-xs font-black text-white shadow-sm">
              SA
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white">Super Admin</p>
              <p className="truncate text-[10px] text-neutral-400">
                {sessionEmail}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            title="Cerrar sesión"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-neutral-400 transition-colors hover:border-red-500/30 hover:bg-red-500/20 hover:text-red-400 cursor-pointer"
          >
            <MaterialIcon name="logout" size={16} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className={`platform-app-shell min-h-screen bg-[#131418] text-neutral-900 flex flex-col lg:flex-row p-0 lg:p-3 gap-0 ${
        sidebarCollapsed ? "lg:gap-0" : "lg:gap-3"
      }`}
    >
      <header className="platform-sidebar-chrome sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#131418] px-4 py-3 lg:hidden text-white">
        <Link href="/superadmin" className="flex items-center gap-2">
          <Image
            src="/deinsa logo.svg"
            alt="Deinsa Global"
            width={120}
            height={47}
            className="h-7 w-auto object-contain invert"
            priority
          />
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#F05A28]">
            Super Admin
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Abrir menú"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white"
        >
          <MaterialIcon name={mobileMenuOpen ? "close" : "menu"} size={20} />
        </button>
      </header>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-neutral-950/70 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="platform-sidebar fixed inset-y-0 left-0 z-50 w-72 border-r border-white/10 bg-[#131418] shadow-2xl">
            {sidebar}
          </aside>
        </div>
      )}

      <div className="relative hidden lg:block lg:shrink-0 sticky top-3 self-start h-[calc(100vh-1.5rem)] z-30">
        <aside
          className={`platform-sidebar h-full rounded-3xl overflow-hidden bg-[#131418] transition-all duration-300 ${
            sidebarCollapsed
              ? "w-0 opacity-0 border-0 pointer-events-none"
              : "w-64 xl:w-72 border border-white/10 shadow-xl"
          }`}
        >
          <div className="h-full w-64 xl:w-72 overflow-y-auto">{sidebar}</div>
        </aside>
        <SidebarEdgeToggle collapsed={sidebarCollapsed} onToggle={toggleSidebar} />
      </div>

      <main className="platform-canvas flex-1 min-w-0 rounded-none lg:rounded-3xl bg-[#FAF7F2] border border-[#EAE5DB] shadow-sm overflow-hidden">
        <div className="w-full px-4 py-6 sm:px-8 lg:px-10 lg:py-8">
          {children}
        </div>
      </main>
      <ControlSessionToast
        userEmail={sessionEmail}
        userName="Super Admin"
        userDepartment={AdminStateService.getLeaderDepartment("supervisor@gmail.com")}
        userRole="superadmin"
      />
    </div>
  );
}
