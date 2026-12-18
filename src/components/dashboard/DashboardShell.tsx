"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOutUser } from "@/src/actions/profile";
import { signOutAdminSession } from "@/src/actions/adminAuth";
import { signOutFirebase } from "@/src/lib/firebase/authService";
import { getFullName, getInitials } from "@/src/services/profileService";
import {
  AdminStateService,
  PasanteUser,
} from "@/src/services/adminStateService";
import {
  isCapitalHumanoDepartment,
  isRelacionesCorporativasDepartment,
  isRndDepartment,
  isLaPlazaDepartment,
} from "@/src/services/adminTypes";
import { useDashboard } from "./DashboardProvider";
import { MaterialIcon } from "./MaterialIcon";
import {
  SidebarEdgeToggle,
  useSidebarCollapsed,
} from "@/src/components/shared/SidebarToggle";
import { ControlSessionToast } from "@/src/components/shared/ControlSessionAlert";
import { LicitacionAlertBanner } from "@/src/components/shared/LicitacionAlertBanner";

interface DashboardShellProps {
  children: React.ReactNode;
}

function describeDashboardRoute(pathname: string): string {
  if (pathname === "/dashboard") return "Visitó Inicio / Módulos";
  if (pathname.startsWith("/dashboard/modulos"))
    return "Entró a Módulos de aprendizaje";
  if (pathname.startsWith("/dashboard/universos"))
    return "Visitó Universos técnicos";
  if (pathname.startsWith("/dashboard/delphos"))
    return "Visitó Delphos (Recursos y Presentación)";
  if (pathname.startsWith("/dashboard/proyectos"))
    return "Visitó Proyectos / Tareas";
  if (pathname.startsWith("/dashboard/capital-humano"))
    return "Entró a Control / C&H";
  if (pathname.startsWith("/dashboard/licitaciones"))
    return "Entró a Notificación (Licitaciones)";
  if (pathname.startsWith("/dashboard/asistencia"))
    return "Entró a Registro de asistencia";
  if (pathname.startsWith("/dashboard/agenda")) 
    return "Visitó Agenda";
  if (pathname.startsWith("/dashboard/noticias"))
    return "Visitó Noticias";
  if (pathname.startsWith("/dashboard/sesion-control-plaza"))
    return "Entró a Sesión Control Plaza";
  if (pathname.startsWith("/dashboard/ranking"))
    return "Visitó Ranking y logros";
  if (pathname.startsWith("/dashboard/chat"))
    return "Entró a Chat con supervisor";
  if (pathname.startsWith("/dashboard/cumpleanos-y-seguimiento"))
    return "Visitó Cumpleaños y seguimiento";
  if (pathname.startsWith("/dashboard/certificado"))
    return "Visitó Certificado final";
  if (pathname.startsWith("/dashboard/ausencias"))
    return "Visitó Ausencias y buzón";
  if (pathname.startsWith("/dashboard/feedback-plataforma"))
    return "Visitó Feedback de la plataforma";
  if (pathname.startsWith("/dashboard/politicas"))
    return "Visitó Privacidad y políticas";
  if (pathname.startsWith("/dashboard/perfil"))
    return "Visitó Perfil de usuario";
  return `Visitó ${pathname}`;
}

function getTabSessionId(): string {
  if (typeof window === "undefined") return "ses-ssr";
  try {
    const existing = window.sessionStorage.getItem("deinsa_tab_session_id");
    if (existing) return existing;
    const created = `ses-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    window.sessionStorage.setItem("deinsa_tab_session_id", created);
    return created;
  } catch {
    return `ses-${Date.now()}`;
  }
}

export function DashboardShell({ children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    profile,
    sessionResolved,
    isAuthorizedSession,
    isSuperAdminPreview,
    isFixedIngenieros,
    ingenierosViewMode,
    setIngenierosViewMode,
    resetIngenierosIncompleteProgress,
    completedCount,
    totalModules,
    overallProgressPercent,
    allModulesCompleted,
    clearLocalSession,
  } = useDashboard();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { collapsed: sidebarCollapsed, toggle: toggleSidebar } =
    useSidebarCollapsed();
  const [signingOut, setSigningOut] = useState(false);
  const [currentPasante, setCurrentPasante] = useState<PasanteUser | null>(
    null,
  );
  const [rankLabel, setRankLabel] = useState<string | null>(null);
  const [stateLoaded, setStateLoaded] = useState(false);
  const [pendingLicitacionAlerts, setPendingLicitacionAlerts] = useState(0);

  useEffect(() => {
    if (sessionResolved && !isAuthorizedSession) {
      const target =
        pathname && pathname.startsWith("/dashboard")
          ? `/login?next=${encodeURIComponent(pathname)}`
          : "/login";
      router.replace(target);
    }
  }, [isAuthorizedSession, pathname, router, sessionResolved]);

  useEffect(() => {
    if (!sessionResolved || !isAuthorizedSession) return;

    const sync = () => {
      const list = AdminStateService.getPasantes();
      const currEmail =
        (typeof window !== "undefined" &&
          window.localStorage.getItem("deinsa_lap_current_user_email")) ||
        profile.email;

      const found =
        list.find((p) => p.email.toLowerCase() === currEmail?.toLowerCase()) ||
        null;
      setCurrentPasante(found);

      const activeSorted = [...list]
        .filter((p) => p.status === "activo" && p.department !== "Sin asignar")
        .sort((a, b) => b.points - a.points);
      const rankIdx = found
        ? activeSorted.findIndex((p) => p.id === found.id)
        : -1;
      setRankLabel(rankIdx !== -1 ? `#${rankIdx + 1}` : null);
      setPendingLicitacionAlerts(
        AdminStateService.getLicitaciones().filter(
          (l) => l.alertPendingApproval
        ).length
      );
      if (AdminStateService.hasSyncedFromServer()) {
        setStateLoaded(true);
      }
    };

    sync();
    const currEmail =
      (typeof window !== "undefined" &&
        window.localStorage.getItem("deinsa_lap_current_user_email")) ||
      profile.email;
    const sessionId = getTabSessionId();

    if (currEmail && currEmail !== "pasante@deinsaglobal.com") {
      AdminStateService.trackPasanteActivity({
        email: currEmail,
        route: pathname,
        action: describeDashboardRoute(pathname),
        sessionId,
      });
    }

    const heartbeat = window.setInterval(() => {
      if (currEmail && currEmail !== "pasante@deinsaglobal.com") {
        AdminStateService.pingPasantePresence(currEmail, pathname, sessionId);
      }
    }, 30000);

    const handlePageHide = () => {
      if (
        currEmail &&
        currEmail !== "pasante@deinsaglobal.com" &&
        typeof navigator !== "undefined" &&
        typeof navigator.sendBeacon === "function"
      ) {
        const payload = JSON.stringify({
          type: "end_pasante_session",
          email: currEmail,
          sessionId,
        });
        navigator.sendBeacon(
          "/api/live-state",
          new Blob([payload], { type: "application/json" }),
        );
      }
    };

    window.addEventListener("pagehide", handlePageHide);
    const unsub = AdminStateService.subscribeLiveState(sync, 1500);
    return () => {
      window.clearInterval(heartbeat);
      window.removeEventListener("pagehide", handlePageHide);
      unsub();
    };
  }, [isAuthorizedSession, pathname, profile.email, sessionResolved]);

  const bypassDepartmentLock = isSuperAdminPreview || isFixedIngenieros;
  const isBlocked =
    !bypassDepartmentLock && currentPasante?.status === "bloqueado";
  const isPending =
    !bypassDepartmentLock &&
    (!currentPasante ||
      currentPasante.status === "pendiente_departamento" ||
      currentPasante.department === "Sin asignar");
  const isLocked =
    !bypassDepartmentLock && stateLoaded && (isPending || isBlocked);
  const isRndUser =
    isSuperAdminPreview ||
    isFixedIngenieros ||
    isRndDepartment(currentPasante?.department);
  const isCapitalUser =
    isSuperAdminPreview ||
    isCapitalHumanoDepartment(currentPasante?.department);
  const isRelacionesUser =
    isSuperAdminPreview ||
    isRelacionesCorporativasDepartment(currentPasante?.department);
  const isLaPlazaUser =
    isSuperAdminPreview || isLaPlazaDepartment(currentPasante?.department);
  const effectiveAllModulesCompleted =
    allModulesCompleted ||
    (!isFixedIngenieros &&
      (currentPasante?.modulesCompleted || 0) >= totalModules);
  const isGraduated =
    !isSuperAdminPreview &&
    effectiveAllModulesCompleted &&
    Boolean(currentPasante?.onboardingWeekConfirmed);
  const showTrainingItems = isSuperAdminPreview || !isGraduated;
  const showGraduatedItems = isSuperAdminPreview || !isLocked;
  const homeHref = isGraduated
    ? isRndUser
      ? "/dashboard/proyectos"
      : isCapitalUser
      ? "/dashboard/capital-humano"
      : isRelacionesUser
      ? "/dashboard/licitaciones"
      : isLaPlazaUser
      ? "/dashboard/noticias"
      : "/dashboard/agenda"
    : "/dashboard";

  const isOnTrainingOnlyRoute =
    isGraduated &&
    !isLocked &&
    (pathname === "/dashboard" ||
      pathname.startsWith("/dashboard/modulos") ||
      pathname.startsWith("/dashboard/universos") ||
      pathname.startsWith("/dashboard/ranking") ||
      pathname.startsWith("/dashboard/delphos"));

  const isOnIncompleteGraduatedRoute = false;

  const isOnNonRndProyectos =
    pathname.startsWith("/dashboard/proyectos") &&
    !isFixedIngenieros &&
    stateLoaded &&
    !isRndUser;

  const isOnNonCapitalSection =
    (pathname.startsWith("/dashboard/capital-humano") ||
      pathname.startsWith("/dashboard/ruleta")) &&
    stateLoaded &&
    !isCapitalUser;

  const isOnNonRelacionesSection =
    pathname.startsWith("/dashboard/licitaciones") &&
    stateLoaded &&
    !isRelacionesUser;

  const isOnNonLaPlazaSection =
    (pathname.startsWith("/dashboard/noticias") ||
      pathname.startsWith("/dashboard/sesion-control-plaza")) &&
    stateLoaded &&
    !isLaPlazaUser;

  const isOnLockedRoute =
    isLocked && !pathname.startsWith("/dashboard/apariencia");

  useEffect(() => {
    if (isOnTrainingOnlyRoute && (stateLoaded || isFixedIngenieros)) {
      router.replace(homeHref);
    }
  }, [homeHref, isFixedIngenieros, isOnTrainingOnlyRoute, router, stateLoaded]);

  const fullName = currentPasante?.name || getFullName(profile);
  const initials = currentPasante?.name
    ? currentPasante.name.slice(0, 2).toUpperCase()
    : getInitials(profile);

  const navSections = [
    {
      heading: "Navega",
      items: [
        ...(showTrainingItems
          ? [
              {
                label: "Centro de mando",
                href: "/dashboard",
                icon: "space_dashboard",
                active: pathname === "/dashboard",
                badge: isLocked ? "Bloqueado" : null,
                requiresAssignment: true,
              },
              {
                label: "Módulos de enseñanza",
                href: "/dashboard/modulos",
                icon: "menu_book",
                active: pathname.startsWith("/dashboard/modulos"),
                badge: isLocked
                  ? "Bloqueado"
                  : `${completedCount}/${totalModules}`,
                requiresAssignment: true,
              },
              {
                label: "Universos Técnicos",
                href: "/dashboard/universos",
                icon: "travel_explore",
                active: pathname.startsWith("/dashboard/universos"),
                badge: isLocked ? "Bloqueado" : "Pistas",
                requiresAssignment: true,
              },
            ]
          : []),
        ...(showGraduatedItems && isRndUser
          ? [
              {
                label: "TableroLab",
                href: "/dashboard/proyectos",
                icon: "view_kanban",
                active: pathname.startsWith("/dashboard/proyectos"),
                badge: isLocked ? "Bloqueado" : "R&D",
                requiresAssignment: true,
              },
            ]
          : []),
        ...(showGraduatedItems && isCapitalUser
          ? [
              {
                label: "Control",
                href: "/dashboard/capital-humano",
                icon: "badge",
                active: pathname.startsWith("/dashboard/capital-humano"),
                badge: isLocked ? "Bloqueado" : "C&H",
                requiresAssignment: true,
              },
              {
                label: "Ruleta de Control",
                href: "/dashboard/ruleta",
                icon: "casino",
                active: pathname.startsWith("/dashboard/ruleta"),
                badge: isLocked ? "Bloqueado" : "C&H",
                requiresAssignment: true,
              },
            ]
          : []),
        ...(isRelacionesUser
          ? [
              {
                label: "Notificación",
                href: "/dashboard/licitaciones",
                icon: "notifications_active",
                active: pathname.startsWith("/dashboard/licitaciones"),
                badge: isLocked
                  ? "Bloqueado"
                  : pendingLicitacionAlerts > 0
                  ? `${pendingLicitacionAlerts} nueva`
                  : "RC",
                requiresAssignment: true,
              },
            ]
          : []),
        ...(showTrainingItems
          ? [
              {
                label: "Delphos",
                href: "/dashboard/delphos",
                icon: "co_present",
                active: pathname.startsWith("/dashboard/delphos"),
                badge: isLocked ? "Bloqueado" : "Oficial",
                requiresAssignment: true,
              },
            ]
          : []),
        ...(showGraduatedItems && isLaPlazaUser
          ? [
              {
                label: "Noticias",
                href: "/dashboard/noticias",
                icon: "newspaper",
                active: pathname.startsWith("/dashboard/noticias"),
                badge: isLocked ? "Bloqueado" : "Plaza",
                requiresAssignment: true,
              },
              {
                label: "Control Sesión",
                href: "/dashboard/sesion-control-plaza",
                icon: "admin_panel_settings",
                active: pathname.startsWith("/dashboard/sesion-control-plaza"),
                badge: isLocked ? "Bloqueado" : "Plaza",
                requiresAssignment: true,
              },
            ]
          : []),
      ],
    },
    {
      heading: "Mi espacio",
      items: [
        {
          label: "Asistencia",
          href: "/dashboard/asistencia",
          icon: "fact_check",
          active: pathname.startsWith("/dashboard/asistencia"),
          badge: isLocked ? "Bloqueado" : null,
          requiresAssignment: true,
        },
        {
          label: "Agenda",
          href: "/dashboard/agenda",
          icon: "schedule",
          active: pathname.startsWith("/dashboard/agenda"),
          badge: isLocked ? "Bloqueado" : null,
          requiresAssignment: true,
        },
        ...(showTrainingItems
          ? [
              {
                label: "Ranking y logros",
                href: "/dashboard/ranking",
                icon: "workspace_premium",
                active: pathname.startsWith("/dashboard/ranking"),
                badge: isLocked ? "Bloqueado" : rankLabel,
                requiresAssignment: true,
              },
            ]
          :[

          ]),
        {
          label: "WebChat",
          href: "/dashboard/chat",
          icon: "mail",
          active: pathname.startsWith("/dashboard/chat"),
          badge: "En vivo",
          requiresAssignment: false,
        },
        {
          label: "Cumpleaños y seguimiento",
          href: "/dashboard/cumpleanos-y-seguimiento",
          icon: "cake",
          active: pathname.startsWith("/dashboard/cumpleanos-y-seguimiento"),
          badge: isLocked ? "Bloqueado" : null,
          requiresAssignment: true,
        },
      ],
    },
    {
      heading: "Cuenta",
      items: [
        {
          label: "Certificado final",
          href: "/dashboard/certificado",
          icon: "workspace_premium",
          active: pathname.startsWith("/dashboard/certificado"),
          badge: isLocked ? "Bloqueado" : effectiveAllModulesCompleted ? "Listo" : null,
          requiresAssignment: true,
        },
        {
          label: "Ausencias y buzón",
          href: "/dashboard/ausencias",
          icon: "description",
          active: pathname.startsWith("/dashboard/ausencias"),
          badge: isLocked ? "Bloqueado" : null,
          requiresAssignment: true,
        },
        {
          label: "Feedback plataforma",
          href: "/dashboard/feedback-plataforma",
          icon: "campaign",
          active: pathname.startsWith("/dashboard/feedback-plataforma"),
          badge: isLocked ? "Bloqueado" : null,
          requiresAssignment: true,
        },
        {
          label: "Privacidad y políticas",
          href: "/dashboard/politicas",
          icon: "policy",
          active: pathname.startsWith("/dashboard/politicas"),
          badge: isLocked ? "Bloqueado" : null,
          requiresAssignment: true,
        },
        {
          label: "Perfil de usuario",
          href: "/dashboard/perfil",
          icon: "person",
          active: pathname.startsWith("/dashboard/perfil"),
          badge: isLocked ? "Bloqueado" : null,
          requiresAssignment: true,
        },
        {
          label: "Apariencia de la plataforma",
          href: "/apariencia",
          icon: "palette",
          active: pathname.startsWith("/dashboard/apariencia"),
          badge: null,
          requiresAssignment: false,
        },
      ],
    },
  ].filter((sec) => sec.items.length > 0);

  const levelTitle = isLocked
    ? "En espera"
    : completedCount === totalModules
      ? "Certificado LAP"
      : completedCount >= 5
        ? "Constructor"
        : completedCount >= 2
          ? "En progreso"
          : "Explorador";

  async function handleQuickSignOut() {
    setSigningOut(true);
    try {
      const currEmail =
        (typeof window !== "undefined" &&
          window.localStorage.getItem("deinsa_lap_current_user_email")) ||
        profile.email;
      if (currEmail && currEmail !== "pasante@deinsaglobal.com") {
        AdminStateService.endPasanteSession(currEmail, getTabSessionId());
      }
      await signOutFirebase();
      await signOutUser();
      await signOutAdminSession();
      window.localStorage.removeItem("deinsa_admin_current_user_email");
      window.dispatchEvent(new Event("deinsa_appearance_identity_changed"));
      clearLocalSession();
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const sidebarContent = (
    <div className="dashboard-sidebar-content flex h-full flex-col justify-between bg-[#131418] px-4 py-6 text-white">
      <div>
        <Link
          href={isLocked ? "/dashboard" : homeHref}
          onClick={() => setMobileMenuOpen(false)}
          className="flex flex-col gap-1.5 px-2"
        >
          <Image
            src="/deinsa logo.svg"
            alt="Deinsa Global Intelligence"
            width={142}
            height={56}
            className="h-8 w-auto object-contain object-left invert"
            priority
          />
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#F05A28]">
            {isSuperAdminPreview
              ? "Vista Pasante · Permisos Totales"
              : isFixedIngenieros
              ? "Research and Developer · Cuenta Fija"
              : currentPasante && currentPasante.department !== "Sin asignar"
              ? currentPasante.department
              : "Onboarding · En espera"}
          </span>
        </Link>

        {/* Menú de navegación */}
        <div className="mt-6 space-y-4">
          {navSections.map((sec) => (
            <div key={sec.heading}>
              <p className="px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-400">
                {sec.heading}
              </p>
              <nav className="mt-1.5 space-y-1" aria-label={sec.heading}>
                {sec.items.map((item) => {
                  const lockedItem = isLocked && item.requiresAssignment;
                  return (
                    <Link
                      key={item.href}
                      href={lockedItem ? "/dashboard" : item.href}
                      onClick={(e) => {
                        if (lockedItem) e.preventDefault();
                        setMobileMenuOpen(false);
                      }}
                      className={`flex items-center justify-between gap-2 rounded-2xl px-3 py-2 text-[12px] font-semibold transition-all duration-150 ${
                        lockedItem
                          ? "text-neutral-600 opacity-60 hover:bg-white/[0.03]"
                          : item.active
                            ? "bg-[#F05A28] text-white shadow-md shadow-[#F05A28]/25"
                            : "text-neutral-400 hover:bg-white/[0.07] hover:text-white"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <MaterialIcon
                          name={lockedItem ? "lock" : item.icon}
                          size={17}
                          filled={!lockedItem && item.active}
                          className={
                            lockedItem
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
                          className={`shrink-0 rounded-full px-2 py-0.2 text-[10px] font-bold ${
                            lockedItem
                              ? "bg-white/5 text-neutral-500"
                              : item.active
                                ? "bg-black/20 text-white"
                                : item.badge === "Listo" ||
                                    item.badge === "En vivo"
                                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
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
          ))}
        </div>
      </div>

      {/* Zona inferior */}
      <div className="space-y-3 pt-4 border-t border-white/10">
        {isFixedIngenieros && (
          <div className="rounded-2xl border border-[#F05A28]/35 bg-[#1C1E24] p-3 text-xs space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#F05A28]">
                Modo de vista R&amp;D
              </p>
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-bold text-neutral-300">
                Fijo
              </span>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              <button
                type="button"
                onClick={() => setIngenierosViewMode("completed")}
                className={`flex items-center justify-between rounded-xl px-2.5 py-2 text-left text-[11px] font-bold transition-colors cursor-pointer ${
                  ingenierosViewMode === "completed"
                    ? "bg-[#F05A28] text-white shadow-sm"
                    : "bg-white/5 text-neutral-300 hover:bg-white/10"
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <MaterialIcon name="check_circle" size={14} />
                  <span>Módulos terminados</span>
                </span>
                <span className="text-[10px] opacity-90">8/8</span>
              </button>
              <button
                type="button"
                onClick={() => setIngenierosViewMode("incomplete")}
                className={`flex items-center justify-between rounded-xl px-2.5 py-2 text-left text-[11px] font-bold transition-colors cursor-pointer ${
                  ingenierosViewMode === "incomplete"
                    ? "bg-[#F05A28] text-white shadow-sm"
                    : "bg-white/5 text-neutral-300 hover:bg-white/10"
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <MaterialIcon name="hourglass_top" size={14} />
                  <span>Sin terminar</span>
                </span>
                <span className="text-[10px] opacity-90">
                  {ingenierosViewMode === "incomplete"
                    ? `${completedCount}/${totalModules}`
                    : "0/8"}
                </span>
              </button>
            </div>
            {ingenierosViewMode === "incomplete" && completedCount > 0 && (
              <button
                type="button"
                onClick={resetIngenierosIncompleteProgress}
                className="w-full rounded-lg border border-white/10 bg-white/5 py-1 text-[10px] font-bold text-neutral-300 hover:bg-white/10 cursor-pointer"
              >
                Reiniciar vista a 0/8 módulos
              </button>
            )}
          </div>
        )}

        {isSuperAdminPreview && (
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
                href="/lider"
                className="rounded-xl bg-blue-600/30 border border-blue-500/30 py-1.5 text-center text-[11px] font-bold text-blue-300 hover:bg-blue-600 hover:text-white transition-colors"
              >
                Cambiar a Vista Líder
              </Link>
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-white/10 bg-[#1C1E24] p-3.5 shadow-sm">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider">
            <span className="text-neutral-400">
              {isLocked ? "Bloqueado" : `Nivel ${completedCount + 1}`}
            </span>
            <span className="text-[#F05A28]">
              {isLocked
                ? "0 / 8"
                : `${completedCount} / ${totalModules} módulos`}
            </span>
          </div>
          <p className="mt-1 text-sm font-bold text-white">{levelTitle}</p>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-[#F05A28] transition-all duration-500"
              style={{
                width: `${isLocked ? 0 : Math.max(overallProgressPercent, 4)}%`,
              }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#1C1E24] p-3 shadow-sm">
          <Link
            href={isLocked ? "/dashboard/chat" : "/dashboard/perfil"}
            onClick={() => setMobileMenuOpen(false)}
            className="flex min-w-0 items-center gap-2.5 group"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F05A28] text-xs font-extrabold text-white shadow-sm">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white group-hover:text-[#F05A28] transition-colors">
                {fullName}
              </p>
              <p className="truncate text-[11px] text-neutral-400">
                {currentPasante?.email || profile.email}
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={handleQuickSignOut}
            disabled={signingOut}
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-neutral-400 transition-colors hover:border-red-500/30 hover:bg-red-500/20 hover:text-red-400 disabled:opacity-50 cursor-pointer"
          >
            <MaterialIcon name="logout" size={16} />
          </button>
        </div>
      </div>
    </div>
  );

  if (!sessionResolved || !isAuthorizedSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#131418] px-4 text-white">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#1C1E24] p-8 text-center shadow-2xl space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F05A28]/20 text-[#F05A28]">
            <MaterialIcon name="lock" size={24} />
          </div>
          <h1 className="text-lg font-extrabold tracking-tight">
            {!sessionResolved
              ? "Verificando autorización..."
              : "Inicia sesión para continuar"}
          </h1>
          <p className="text-xs leading-relaxed text-neutral-400">
            {!sessionResolved
              ? "Validando tu sesión institucional en Deinsa Global..."
              : "No tienes una sesión activa. Inicia sesión con tu correo y contraseña para entrar a Asistencia, Ausencias y demás secciones."}
          </p>
          {sessionResolved && (
            <Link
              href={`/login?next=${encodeURIComponent(pathname || "/dashboard")}`}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#F05A28] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#E04D1B] transition-colors"
            >
              Ir a iniciar sesión
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`platform-app-shell dashboard-shell min-h-screen bg-[#131418] text-neutral-900 flex flex-col lg:flex-row p-0 lg:p-3 gap-0 ${
        sidebarCollapsed ? "lg:gap-0" : "lg:gap-3"
      }`}
    >
      {/* Barra móvil */}
      <header className="platform-sidebar-chrome dashboard-sidebar-chrome no-print sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#131418] px-4 py-3 lg:hidden text-white">
        <Link
          href={isLocked ? "/dashboard/chat" : homeHref}
          className="flex items-center gap-2"
        >
          <Image
            src="/deinsa logo.svg"
            alt="Deinsa Global Intelligence"
            width={120}
            height={47}
            className="h-8 w-auto object-contain invert"
            priority
          />
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-label="Abrir menú de navegación"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white"
        >
          <MaterialIcon name={mobileMenuOpen ? "close" : "menu"} size={22} />
        </button>
      </header>

      {/* Drawer móvil */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-neutral-950/70 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="platform-sidebar dashboard-sidebar fixed inset-y-0 left-0 z-50 w-72 border-r border-white/10 bg-[#131418] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Sidebar escritorio */}
      <div className="no-print relative hidden lg:block lg:shrink-0 sticky top-3 self-start h-[calc(100vh-1.5rem)] z-30">
        <aside
          className={`platform-sidebar dashboard-sidebar h-full rounded-3xl overflow-hidden bg-[#131418] transition-all duration-300 ${
            sidebarCollapsed
              ? "w-0 opacity-0 border-0 pointer-events-none"
              : "w-64 xl:w-72 border border-white/10 shadow-xl"
          }`}
        >
          <div className="h-full w-64 xl:w-72 overflow-y-auto">
            {sidebarContent}
          </div>
        </aside>
        <SidebarEdgeToggle
          collapsed={sidebarCollapsed}
          onToggle={toggleSidebar}
        />
      </div>

      {/* Lienzo Principal */}
      <main className="platform-canvas dashboard-canvas flex-1 min-w-0 rounded-none lg:rounded-3xl bg-[#FAF7F2] border border-[#EAE5DB] shadow-sm">
        <div className="w-full px-4 py-6 sm:px-8 lg:px-10 lg:py-8">
          {!isLocked && isRelacionesUser && (
            <LicitacionAlertBanner
              userEmail={currentPasante?.email || profile.email}
              userName={fullName}
              targetHref="/dashboard/licitaciones"
              hideLinkButton={pathname.startsWith("/dashboard/licitaciones")}
            />
          )}

          {isFixedIngenieros && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EAE5DB] bg-white px-4 py-2.5 shadow-2xs">
              <div className="flex items-center gap-2 text-xs">
                <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <span className="font-extrabold text-[#121316]">
                  Cuenta fija R&amp;D (ingenieros2026@gmail.com)
                </span>
                <span className="hidden sm:inline text-[#6C707A]">
                  · Sin espera de líder · Elige cómo quieres visualizar la
                  plataforma:
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIngenierosViewMode("completed")}
                  className={`rounded-xl px-3 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                    ingenierosViewMode === "completed"
                      ? "bg-[#121316] text-white"
                      : "bg-[#FAF7F2] text-neutral-700 hover:bg-[#EFE9DF]"
                  }`}
                >
                  Con módulos terminados (8/8)
                </button>
                <button
                  type="button"
                  onClick={() => setIngenierosViewMode("incomplete")}
                  className={`rounded-xl px-3 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                    ingenierosViewMode === "incomplete"
                      ? "bg-[#F05A28] text-white"
                      : "bg-[#FAF7F2] text-neutral-700 hover:bg-[#EFE9DF]"
                  }`}
                >
                  Sin terminar (
                  {ingenierosViewMode === "incomplete" ? completedCount : 0}/8)
                </button>
              </div>
            </div>
          )}

          {!bypassDepartmentLock && !stateLoaded ? (
            <div className="mx-auto my-12 max-w-md text-center text-sm text-[#6C707A]">
              Verificando estado de tu cuenta...
            </div>
          ) : isOnLockedRoute ? (
            <div className="mx-auto max-w-xl my-12 rounded-3xl border-2 border-dashed border-[#F05A28]/40 bg-white p-8 text-center space-y-4 shadow-sm">
              <div className="flex h-14 w-14 mx-auto items-center justify-center rounded-2xl bg-[#F05A28] text-white shadow-md">
                <MaterialIcon name="lock" size={28} />
              </div>
              <h2 className="text-xl font-black text-[#121316]">
                {isBlocked
                  ? "Acceso restringido por el supervisor"
                  : "Cuenta nueva en espera de departamento"}
              </h2>
              <p className="text-xs text-neutral-600 leading-relaxed">
                {isBlocked
                  ? "Tu cuenta se encuentra pausada por administración. Comunícate con tu líder o supervisor para revisar tu acceso."
                  : "Tu cuenta está completamente bloqueada hasta que el líder de tu departamento te seleccione y habilite tu acceso. En cuanto seas asignado, todas las secciones de tu departamento y de la plataforma se abrirán automáticamente en tiempo real."}
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => void handleQuickSignOut()}
                  disabled={signingOut}
                  className="rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] px-5 py-2.5 text-xs font-bold text-[#121316] hover:bg-[#EFE9DF] cursor-pointer"
                >
                  {signingOut ? "Saliendo..." : "Cerrar sesión"}
                </button>
              </div>
            </div>
          ) : (pathname.startsWith("/dashboard/proyectos") ||
              pathname.startsWith("/dashboard/capital-humano") ||
              pathname.startsWith("/dashboard/ruleta") ||
              pathname.startsWith("/dashboard/licitaciones") ||
              pathname.startsWith("/dashboard/noticias") ||
              pathname.startsWith("/dashboard/sesion-control-plaza")) &&
            !stateLoaded ? (
            <div className="mx-auto my-12 max-w-md text-center text-sm text-[#6C707A]">
              Verificando acceso...
            </div>
          ) : isOnIncompleteGraduatedRoute ? (
            <div className="mx-auto max-w-xl my-12 rounded-3xl border-2 border-dashed border-[#F05A28]/40 bg-white p-8 text-center space-y-4 shadow-sm">
              <div className="flex h-14 w-14 mx-auto items-center justify-center rounded-2xl bg-[#F05A28] text-white shadow-md">
                <MaterialIcon name="lock" size={28} />
              </div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
                SECCIÓN DESBLOQUEADA AL COMPLETAR LOS 8 MÓDULOS
              </p>
              <h2 className="text-xl font-black text-[#121316]">
                Completa tus módulos de enseñanza primero
              </h2>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Llevas {completedCount} de {totalModules} módulos aprobados. Al
                terminar todos los módulos se habilitará esta sección.
              </p>
              <div className="flex justify-center pt-2">
                <Link
                  href="/dashboard/modulos"
                  className="rounded-xl bg-[#F05A28] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#E04D1B]"
                >
                  Ir a Módulos de enseñanza
                </Link>
              </div>
            </div>
          ) : isOnTrainingOnlyRoute ? (
            <div className="mx-auto my-12 max-w-md text-center text-sm text-[#6C707A]">
              Redirigiendo a tu espacio activo...
            </div>
          ) : isOnNonRelacionesSection ? (
            <div className="mx-auto max-w-xl my-12 rounded-3xl border-2 border-dashed border-[#F05A28]/40 bg-white p-8 text-center space-y-4 shadow-sm">
              <div className="flex h-14 w-14 mx-auto items-center justify-center rounded-2xl bg-[#F05A28] text-white shadow-md">
                <MaterialIcon name="lock" size={28} />
              </div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
                MÓDULO EXCLUSIVO · RELACIONES CORPORATIVAS
              </p>
              <h2 className="text-xl font-black text-[#121316]">
                La sección Notificación es exclusiva de Relaciones Corporativas
              </h2>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Tu departamento asignado ({currentPasante?.department || "Sin asignar"}) no administra el centro de alertas y licitaciones.
              </p>
              <div className="flex justify-center pt-2">
                <Link
                  href={homeHref}
                  className="rounded-xl bg-[#F05A28] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#E04D1B]"
                >
                  Volver a mi espacio
                </Link>
              </div>
            </div>
          ) : isOnNonCapitalSection ? (
            <div className="mx-auto max-w-xl my-12 rounded-3xl border-2 border-dashed border-[#F05A28]/40 bg-white p-8 text-center space-y-4 shadow-sm">
              <div className="flex h-14 w-14 mx-auto items-center justify-center rounded-2xl bg-[#F05A28] text-white shadow-md">
                <MaterialIcon name="lock" size={28} />
              </div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
                MÓDULO EXCLUSIVO · CAPITAL HUMANO
              </p>
              <h2 className="text-xl font-black text-[#121316]">
                Esta sección es exclusiva para Capital Humano
              </h2>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Tu departamento asignado (
                {currentPasante?.department || "Sin asignar"}) no administra el
                panel de Capital Humano.
              </p>
              <div className="flex justify-center pt-2">
                <Link
                  href={homeHref}
                  className="rounded-xl bg-[#F05A28] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#E04D1B]"
                >
                  Volver a mi espacio
                </Link>
              </div>
            </div>
            ) : isOnNonLaPlazaSection ? (
            <div className="mx-auto max-w-xl my-12 rounded-3xl border-2 border-dashed border-[#F05A28]/40 bg-white p-8 text-center space-y-4 shadow-sm">
              <div className="flex h-14 w-14 mx-auto items-center justify-center rounded-2xl bg-[#F05A28] text-white shadow-md">
                <MaterialIcon name="lock" size={28} />
              </div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
                MÓDULO EXCLUSIVO · PLAZA DIGITAL
              </p>
              <h2 className="text-xl font-black text-[#121316]">
                Esta sección es exclusiva para Plaza Digital
              </h2>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Tu departamento asignado (
                {currentPasante?.department || "Sin asignar"}) no administra el
                panel de Noticias ni Control Plaza.
              </p>
              <div className="flex justify-center pt-2">
                <Link
                  href={homeHref}
                  className="rounded-xl bg-[#F05A28] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#E04D1B]"
                >
                  Volver a mi espacio
                </Link>
              </div>
            </div>
          ) : isOnNonRndProyectos ? (
            <div className="mx-auto max-w-xl my-12 rounded-3xl border-2 border-dashed border-[#F05A28]/40 bg-white p-8 text-center space-y-4 shadow-sm">
              <div className="flex h-14 w-14 mx-auto items-center justify-center rounded-2xl bg-[#F05A28] text-white shadow-md">
                <MaterialIcon name="lock" size={28} />
              </div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
                MÓDULO EXCLUSIVO · DEPARTAMENTO R&amp;D
              </p>
              <h2 className="text-xl font-black text-[#121316]">
                TableroLab solo está disponible para el departamento de R&amp;D
              </h2>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Tu departamento asignado ({currentPasante?.department || "Sin asignar"}) no utiliza este tablero ágil de Research and Developer.
              </p>
              <div className="flex justify-center pt-2">
                <Link
                  href="/dashboard"
                  className="rounded-xl bg-[#F05A28] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#E04D1B]"
                >
                  Volver al Centro de mando
                </Link>
              </div>
            </div>
          ) : (
            children
          )}
        </div>
      </main>
      {!isLocked && (
        <ControlSessionToast
          userEmail={currentPasante?.email || profile.email}
          userName={fullName}
          userDepartment={
            currentPasante?.department &&
            currentPasante.department !== "Sin asignar"
              ? currentPasante.department
              : profile.department || "Research and Developer"
          }
          userRole={isSuperAdminPreview ? "superadmin" : "pasante"}
        />
      )}
    </div>
  );
}
