"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import { signOutAdminSession } from "@/src/actions/adminAuth";
import { signOutFirebase } from "@/src/lib/firebase/authService";
import { AdminStateService } from "@/src/services/adminStateService";
import {
  isAllDepartmentsSector,
  isCapitalHumanoDepartment,
  isGlobalSupervisorEmail,
  isPlazaDigitalDepartment,
  isRelacionesCorporativasDepartment,
  isRndDepartment,
  type LeaderUser,
} from "@/src/services/adminTypes";
import {
  SidebarEdgeToggle,
  useSidebarCollapsed,
} from "@/src/components/shared/SidebarToggle";
import { ControlSessionToast } from "@/src/components/shared/ControlSessionAlert";
import { LicitacionAlertBanner } from "@/src/components/shared/LicitacionAlertBanner";
import { FeedbackAlertBanner } from "@/src/components/shared/FeedbackAlertBanner";

interface LiderSessionContextValue {
  sessionEmail: string;
  sessionRole: "lider" | "superadmin";
  leaderDept: string;
  isAllDepartments: boolean;
  leaderRecord: LeaderUser | null;
}

const LiderSessionContext = createContext<LiderSessionContextValue>({
  sessionEmail: "supervisor@gmail.com",
  sessionRole: "lider",
  leaderDept: "Todos los departamentos",
  isAllDepartments: true,
  leaderRecord: null,
});

export function useLiderSession() {
  return useContext(LiderSessionContext);
}

interface LiderShellProps {
  children: React.ReactNode;
  sessionEmail?: string;
  sessionRole?: "lider" | "superadmin";
}

export function LiderShell({
  children,
  sessionEmail = "supervisor@gmail.com",
  sessionRole = "lider",
}: LiderShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { collapsed: sidebarCollapsed, toggle: toggleSidebar } =
    useSidebarCollapsed();
  const [leaderDept, setLeaderDept] = useState(() =>
    sessionRole === "superadmin" || isGlobalSupervisorEmail(sessionEmail)
      ? "Todos los departamentos"
      : "Sin asignar",
  );
  const [leaderRecord, setLeaderRecord] = useState<LeaderUser | null>(null);
  const [stateLoaded, setStateLoaded] = useState(false);
  const [deptCount, setDeptCount] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [certifiedCount, setCertifiedCount] = useState(0);
  const [pendingLicitacionAlerts, setPendingLicitacionAlerts] = useState(0);
  const [pendingFeedbackAlerts, setPendingFeedbackAlerts] = useState(0);

  useEffect(() => {
    const sync = () => {
      const leaders = AdminStateService.getLeaders();
      const foundLeader =
        leaders.find(
          (l) => l.email.toLowerCase() === sessionEmail.toLowerCase(),
        ) || null;
      setLeaderRecord(foundLeader);

      const dept =
        sessionRole === "superadmin"
          ? "Todos los departamentos"
          : foundLeader?.sector ||
            (isGlobalSupervisorEmail(sessionEmail)
              ? "Todos los departamentos"
              : "Sin asignar");
      setLeaderDept(dept);

      const allDeptsScope =
        sessionRole === "superadmin" ||
        isAllDepartmentsSector(dept) ||
        isGlobalSupervisorEmail(sessionEmail);

      const list = AdminStateService.getPasantes();
      setDeptCount(
        list.filter((p) =>
          allDeptsScope
            ? p.status === "activo" && p.department !== "Sin asignar"
            : p.department === dept
        ).length
      );
      setPendingCount(
        list.filter((p) => {
          const isUnassigned =
            p.status === "pendiente_departamento" ||
            p.department === "Sin asignar";
          if (!isUnassigned) return false;
          if (allDeptsScope) return true;
          return !(p.rejectedDepartments || []).includes(dept);
        }).length
      );
      setCertifiedCount(
        list.filter(
          (p) =>
            (allDeptsScope || p.department === dept) &&
            p.modulesCompleted >= 8
        ).length
      );
      setPendingLicitacionAlerts(
        AdminStateService.getLicitaciones().filter(
          (l) => l.alertPendingApproval
        ).length
      );
      setPendingFeedbackAlerts(
        AdminStateService.getPlatformFeedbacks().filter(
          (f) => f.alertPendingApproval
        ).length
      );
      if (AdminStateService.hasSyncedFromServer()) {
        setStateLoaded(true);
      }
    };

    sync();
    return AdminStateService.subscribeLiveState(sync, 1800);
  }, [sessionEmail, sessionRole]);

  const hasApprovedPermissions =
    sessionRole === "superadmin" ||
    (leaderRecord !== null &&
      leaderRecord.status === "activo" &&
      Boolean(leaderRecord.sector) &&
      leaderRecord.sector !== "Sin asignar" &&
      Object.values(leaderRecord.permissions).some(Boolean));

  const isLeaderLocked =
    sessionRole !== "superadmin" && stateLoaded && !hasApprovedPermissions;
  const isAllDepartments =
    sessionRole === "superadmin" ||
    isAllDepartmentsSector(leaderDept) ||
    isGlobalSupervisorEmail(sessionEmail);
  const isRndLeader = isAllDepartments || isRndDepartment(leaderDept);
  const isCapitalLeader =
    isAllDepartments || isCapitalHumanoDepartment(leaderDept);
  const isRelacionesLeader =
    isAllDepartments || isRelacionesCorporativasDepartment(leaderDept);
  const isPlazaLeader =
    isAllDepartments || isPlazaDigitalDepartment(leaderDept);
  const isOnRestrictedProyectos =
    pathname.startsWith("/lider/proyectos") && stateLoaded && !isRndLeader;
  const isOnRestrictedModulos =
    pathname.startsWith("/lider/modulos") && stateLoaded && !isRndLeader;
  const isOnRestrictedCapital =
    pathname.startsWith("/lider/capital-humano") &&
    stateLoaded &&
    !isCapitalLeader;
  const isOnRestrictedLicitaciones =
    pathname.startsWith("/lider/licitaciones") &&
    stateLoaded &&
    !isRelacionesLeader;
  const isOnRestrictedPlaza =
    (pathname.startsWith("/lider/noticias") ||
      pathname.startsWith("/lider/sesion-control-plaza")) &&
    stateLoaded &&
    !isPlazaLeader;

  async function handleSignOut() {
    await signOutFirebase();
    await signOutAdminSession();
    window.localStorage.removeItem("deinsa_admin_current_user_email");
    window.dispatchEvent(new Event("deinsa_appearance_identity_changed"));
    router.push("/portal-acceso");
    router.refresh();
  }

  const navItems = [
    {
      label: "Seguimiento de pasantes",
      href: "/lider",
      icon: "school",
      active: pathname === "/lider",
      badge: isLeaderLocked
        ? "Bloqueado"
        : pendingCount > 0
        ? `${pendingCount} nuevos`
        : String(deptCount),
    },
    {
      label: "Historial",
      href: "/lider/historial",
      icon: "history",
      active: pathname.startsWith("/lider/historial"),
      badge: isLeaderLocked ? "Bloqueado" : "En vivo",
    },
    {
      label: "WebChat",
      href: "/lider/chat",
      icon: "mail",
      active: pathname.startsWith("/lider/chat"),
      badge: isLeaderLocked ? "Bloqueado" : "En vivo",
    },
    {
      label: "Asistencia",
      href: "/lider/asistencia",
      icon: "fact_check",
      active: pathname.startsWith("/lider/asistencia"),
      badge: isLeaderLocked ? "Bloqueado" : "Código",
    },
    {
      label: "Agenda",
      href: "/lider/agenda",
      icon: "calendar_month",
      active: pathname.startsWith("/lider/agenda"),
      badge: isLeaderLocked ? "Bloqueado" : "En vivo",
    },
    {
      label: "Ausencias y buzón",
      href: "/lider/ausencias",
      icon: "description",
      active: pathname.startsWith("/lider/ausencias"),
      badge: isLeaderLocked ? "Bloqueado" : null,
    },
    ...(isRndLeader
      ? [
          {
            label: "Módulos & Feedback",
            href: "/lider/modulos",
            icon: "menu_book",
            active: pathname.startsWith("/lider/modulos"),
            badge: isLeaderLocked
              ? "Bloqueado"
              : pendingFeedbackAlerts > 0
              ? `${pendingFeedbackAlerts} nuevo`
              : "R&D",
          },
          {
            label: "TableroLab",
            href: "/lider/proyectos",
            icon: "view_kanban",
            active: pathname.startsWith("/lider/proyectos"),
            badge: isLeaderLocked ? "Bloqueado" : "R&D",
          },
        ]
      : []),
    ...(isCapitalLeader
      ? [
          {
            label: "Control",
            href: "/lider/capital-humano",
            icon: "badge",
            active: pathname.startsWith("/lider/capital-humano"),
            badge: isLeaderLocked ? "Bloqueado" : "C&H",
          },
          {
            label: "Ruleta de Control",
            href: "/lider/ruleta",
            icon: "casino",
            active: pathname.startsWith("/lider/ruleta"),
            badge: isLeaderLocked ? "Bloqueado" : "C&H",
          },
        ]
      : []),
    ...(isRelacionesLeader
      ? [
          {
            label: "Notificación",
            href: "/lider/licitaciones",
            icon: "notifications_active",
            active: pathname.startsWith("/lider/licitaciones"),
            badge: isLeaderLocked
              ? "Bloqueado"
              : pendingLicitacionAlerts > 0
              ? `${pendingLicitacionAlerts} nueva`
              : "RC",
          },
        ]
      : []),
    ...(isPlazaLeader
      ? [
          {
            label: "Noticias",
            href: "/lider/noticias",
            icon: "newspaper",
            active: pathname.startsWith("/lider/noticias"),
            badge: isLeaderLocked ? "Bloqueado" : "Plaza",
          },
          {
            label: "Control Sesión",
            href: "/lider/sesion-control-plaza",
            icon: "admin_panel_settings",
            active: pathname.startsWith("/lider/sesion-control-plaza"),
            badge: isLeaderLocked ? "Bloqueado" : "Plaza",
          },
        ]
      : []),
    {
      label: "Certificados",
      href: "/lider/certificados",
      icon: "workspace_premium",
      active: pathname.startsWith("/lider/certificados"),
      badge: isLeaderLocked ? "Bloqueado" : String(certifiedCount),
    },
    {
      label: "Feedback plataforma",
      href: "/lider/feedback-plataforma",
      icon: "campaign",
      active: pathname.startsWith("/lider/feedback-plataforma"),
      badge: null,
    },
    {
      label: "Privacidad y políticas",
      href: "/lider/politicas",
      icon: "policy",
      active: pathname.startsWith("/lider/politicas"),
      badge: null,
    },
    {
      label: "Apariencia de la plataforma",
      href: "/apariencia",
      icon: "palette",
      active: false,
      badge: null,
    },
  ];

  const sidebar = (
    <div className="platform-sidebar-content flex h-full flex-col justify-between bg-[#131418] px-4 py-6 text-white select-none">
      <div>
        <Link
          href="/lider"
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
              {!stateLoaded
                ? "SUPERVISOR"
                : isLeaderLocked
                ? "SUPERVISOR · EN ESPERA"
                : `LÍDER · ${leaderDept}`}
            </span>
          </div>
        </Link>

        <div className="mt-8">
          <p className="px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-400">
            Supervisor de departamento
          </p>
          <nav className="mt-2.5 space-y-1" aria-label="Navegación Líder">
            {navItems.map((item) => {
              const itemLocked =
                isLeaderLocked &&
                item.href !== "/apariencia" &&
                item.href !== "/lider/politicas" &&
                item.href !== "/lider/feedback-plataforma";
              return (
                <Link
                  key={item.href}
                  href={itemLocked ? "/lider" : item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between gap-2.5 rounded-2xl px-3.5 py-2.5 text-[13px] font-semibold transition-all duration-150 ${
                    itemLocked
                      ? "text-neutral-600 opacity-60 cursor-not-allowed"
                      : item.active
                      ? "bg-[#F05A28] text-white shadow-md shadow-[#F05A28]/25"
                      : "text-neutral-400 hover:bg-white/[0.07] hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <MaterialIcon
                      name={itemLocked ? "lock" : item.icon}
                      size={18}
                      filled={!itemLocked && item.active}
                      className={
                        itemLocked
                          ? "text-neutral-600"
                          : item.active
                          ? "text-white"
                          : "text-neutral-400"
                      }
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge && (
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        itemLocked
                          ? "bg-white/5 text-neutral-500"
                          : item.active
                          ? "bg-black/25 text-white"
                          : "bg-white/10 text-neutral-300"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Zona Inferior: Cambio solo para Super Admin + Usuario Supervisor */}
      <div className="space-y-3 pt-6 border-t border-white/10">
        {sessionRole === "superadmin" && (
          <div className="rounded-2xl border border-[#F05A28]/30 bg-[#1C1E24] p-3 text-xs space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#F05A28]">
              Sesión Super Admin activa
            </p>
            <div className="flex flex-col gap-1.5">
              <Link
                href="/superadmin"
                className="rounded-xl bg-[#F05A28] py-1.5 text-center text-[11px] font-bold text-white hover:bg-[#E04D1B] transition-colors"
              >
                Volver a Super Admin
              </Link>
              <Link
                href="/dashboard"
                className="rounded-xl bg-neutral-800 border border-white/10 py-1.5 text-center text-[11px] font-bold text-neutral-300 hover:bg-white/10 hover:text-white transition-colors"
              >
                Cambiar a Vista Pasante
              </Link>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#1C1E24] p-3 shadow-sm">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F05A28] text-xs font-black text-white shadow-sm">
              {sessionRole === "superadmin" ? "SA" : "SU"}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white">
                {sessionRole === "superadmin"
                  ? "Super Admin (Vista Líder)"
                  : leaderRecord?.name || "Supervisor"}
              </p>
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
    <LiderSessionContext.Provider
      value={{
        sessionEmail,
        sessionRole,
        leaderDept,
        isAllDepartments,
        leaderRecord,
      }}
    >
      <div
        className={`platform-app-shell min-h-screen bg-[#131418] text-neutral-900 flex flex-col lg:flex-row p-0 lg:p-3 gap-0 ${
          sidebarCollapsed ? "lg:gap-0" : "lg:gap-3"
        }`}
      >
        <header className="platform-sidebar-chrome sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#131418] px-4 py-3 lg:hidden text-white">
          <Link href="/lider" className="flex items-center gap-2">
            <Image
              src="/deinsa logo.svg"
              alt="Deinsa Global"
              width={120}
              height={47}
              className="h-7 w-auto object-contain invert"
              priority
            />
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#F05A28]">
              {!stateLoaded
                ? "Supervisor"
                : isLeaderLocked
                ? "En espera"
                : leaderDept}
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
            {!isLeaderLocked && isRelacionesLeader && (
              <LicitacionAlertBanner
                userEmail={sessionEmail}
                userName={
                  sessionRole === "superadmin"
                    ? "Super Admin"
                    : leaderRecord?.name || "Supervisor"
                }
                targetHref="/lider/licitaciones"
                hideLinkButton={pathname.startsWith("/lider/licitaciones")}
              />
            )}
            {!isLeaderLocked && isRndLeader && (
              <FeedbackAlertBanner
                userName={
                  sessionRole === "superadmin"
                    ? "Super Admin"
                    : leaderRecord?.name || "Supervisor"
                }
                targetHref="/lider/modulos?tab=feedback"
              />
            )}
            {isLeaderLocked &&
            !pathname.startsWith("/lider/politicas") &&
            !pathname.startsWith("/lider/feedback-plataforma") ? (
              <div className="mx-auto my-8 max-w-xl rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-sm">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                  <MaterialIcon name="lock" size={32} />
                </div>
                <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
                  SUPERVISOR · ESPERANDO AUTORIZACIÓN DEL SUPER ADMIN
                </p>
                <h1 className="mt-2 text-2xl font-extrabold text-[#121316]">
                  Panel de Supervisor bloqueado hasta asignación de departamento
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-[#6C707A]">
                  Tu cuenta fue registrada correctamente con la clave institucional de líderes.
                  Para desbloquear todas las herramientas y ver a todas las personas registradas,
                  el <strong>Super Admin</strong> debe aprobar tus permisos y asignarte un departamento en su panel.
                </p>
                <div className="mt-6 rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2] p-4 text-xs text-[#4B5563]">
                  <p>
                    <strong>Cuenta:</strong> {sessionEmail}
                  </p>
                  <p className="mt-1">
                    <strong>Estado actual:</strong>{" "}
                    {leaderRecord?.status === "activo"
                      ? "Permisos activos · Falta departamento"
                      : "Bloqueado · Sin permisos ni departamento"}
                  </p>
                </div>
              </div>
            ) : (pathname.startsWith("/lider/proyectos") ||
                pathname.startsWith("/lider/modulos") ||
                pathname.startsWith("/lider/capital-humano") ||
                pathname.startsWith("/lider/licitaciones") ||
                pathname.startsWith("/lider/noticias") ||
                pathname.startsWith("/lider/sesion-control-plaza")) &&
              !stateLoaded ? (
              <div className="mx-auto my-12 max-w-md text-center text-sm text-[#6C707A]">
                Verificando acceso...
              </div>
            ) : isOnRestrictedPlaza ? (
              <div className="mx-auto my-8 max-w-xl rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-sm">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                  <MaterialIcon name="lock" size={32} />
                </div>
                <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
                  MÓDULO EXCLUSIVO · PLAZA DIGITAL
                </p>
                <h1 className="mt-2 text-2xl font-extrabold text-[#121316]">
                  Esta sección es exclusiva para Plaza Digital
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-[#6C707A]">
                  Tu departamento actual es <strong>{leaderDept}</strong>. Los módulos de Noticias y Control Sesión Plaza pertenecen únicamente al departamento de Plaza Digital.
                </p>
                <div className="mt-6">
                  <Link
                    href="/lider"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#F05A28] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#E04D1B]"
                  >
                    Volver al panel de líder
                  </Link>
                </div>
              </div>
            ) : isOnRestrictedLicitaciones ? (
              <div className="mx-auto my-8 max-w-xl rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-sm">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                  <MaterialIcon name="lock" size={32} />
                </div>
                <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
                  MÓDULO EXCLUSIVO · RELACIONES CORPORATIVAS
                </p>
                <h1 className="mt-2 text-2xl font-extrabold text-[#121316]">
                  La sección Notificación es exclusiva de Relaciones Corporativas
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-[#6C707A]">
                  Tu departamento actual es <strong>{leaderDept}</strong>. El centro de alertas de Webmail, SPAM y licitaciones en PDF pertenece únicamente al departamento de Relaciones Corporativas.
                </p>
                <div className="mt-6">
                  <Link
                    href="/lider"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#F05A28] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#E04D1B]"
                  >
                    Volver al panel de líder
                  </Link>
                </div>
              </div>
            ) : isOnRestrictedCapital ? (
              <div className="mx-auto my-8 max-w-xl rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-sm">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                  <MaterialIcon name="lock" size={32} />
                </div>
                <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
                  MÓDULO EXCLUSIVO · CAPITAL HUMANO
                </p>
                <h1 className="mt-2 text-2xl font-extrabold text-[#121316]">
                  Esta sección es exclusiva para Capital Humano
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-[#6C707A]">
                  Tu departamento actual es <strong>{leaderDept}</strong>. El centro de códigos, reportes y configuración de control pertenece únicamente al departamento de Capital Humano.
                </p>
                <div className="mt-6">
                  <Link
                    href="/lider"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#F05A28] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#E04D1B]"
                  >
                    Volver al panel de líder
                  </Link>
                </div>
              </div>
            ) : isOnRestrictedModulos ? (
              <div className="mx-auto my-8 max-w-xl rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-sm">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                  <MaterialIcon name="lock" size={32} />
                </div>
                <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
                  SECCIÓN EXCLUSIVA · RESEARCH &amp; DEVELOPMENT (R&amp;D)
                </p>
                <h1 className="mt-2 text-2xl font-extrabold text-[#121316]">
                  Modificar módulos solo está disponible para líderes de R&amp;D
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-[#6C707A]">
                  Tu departamento actual es <strong>{leaderDept}</strong>. Esta sección es exclusiva para los líderes del departamento de Research &amp; Development (Ingeniería - R&amp;D).
                </p>
                <div className="mt-6">
                  <Link
                    href="/lider"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#F05A28] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#E04D1B]"
                  >
                    Volver al panel de líder
                  </Link>
                </div>
              </div>
            ) : isOnRestrictedProyectos ? (
              <div className="mx-auto my-8 max-w-xl rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-sm">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                  <MaterialIcon name="lock" size={32} />
                </div>
                <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
                  MÓDULO EXCLUSIVO · DEPARTAMENTO R&amp;D
                </p>
                <h1 className="mt-2 text-2xl font-extrabold text-[#121316]">
                  TableroLab solo está disponible para el departamento de R&amp;D
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-[#6C707A]">
                  Tu departamento actual es <strong>{leaderDept}</strong>. Este tablero de proyectos ágiles es exclusivo para líderes y pasantes de Ingeniería - R&amp;D.
                </p>
                <div className="mt-6">
                  <Link
                    href="/lider"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#F05A28] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#E04D1B]"
                  >
                    Volver al panel de líder
                  </Link>
                </div>
              </div>
            ) : (
              children
            )}
          </div>
        </main>
      </div>
      {!isLeaderLocked && (
        <ControlSessionToast
          userEmail={sessionEmail}
          userName={
            sessionRole === "superadmin"
              ? "Super Admin"
              : leaderRecord?.name || "Supervisor"
          }
          userDepartment={leaderDept}
          userRole={sessionRole}
        />
      )}
    </LiderSessionContext.Provider>
  );
}
