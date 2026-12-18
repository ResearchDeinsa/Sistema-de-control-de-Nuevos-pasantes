"use client";

import "./portal-acceso.css";
import Link from "next/link";
import Image from "next/image";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import {
  registerAdminWithFirebase,
  signInAdminWithFirebase,
  signOutFirebase,
} from "@/src/lib/firebase/authService";
import {
  registerLeaderWithCodeAction,
  validateLeaderRegistrationCode,
  verifyAndCreateAdminSession,
} from "@/src/actions/adminAuth";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import { PortalAmbientCanvas } from "@/src/components/auth/PortalAmbientCanvas";
import type { AdminRole } from "@/src/lib/auth/adminSession";
import { AdminStateService } from "@/src/services/adminStateService";

interface TechChip {
  name: string;
  icon: string;
  badgeBg: string;
  iconColor: string;
  hoverBorder: string;
  hoverShadow: string;
}

const TECH_CHIPS: TechChip[] = [
  {
    name: "GitHub",
    icon: "code",
    badgeBg: "bg-white/10 border-white/20",
    iconColor: "text-neutral-200",
    hoverBorder: "hover:border-white/35",
    hoverShadow: "hover:shadow-[0_14px_30px_-8px_rgba(255,255,255,0.18)]",
  },
  {
    name: "React / Next.js",
    icon: "web",
    badgeBg: "bg-sky-500/20 border-sky-400/30",
    iconColor: "text-sky-300",
    hoverBorder: "hover:border-sky-400/50",
    hoverShadow: "hover:shadow-[0_14px_30px_-8px_rgba(56,189,248,0.35)]",
  },
  {
    name: "Node.js / Express",
    icon: "dns",
    badgeBg: "bg-emerald-500/20 border-emerald-400/30",
    iconColor: "text-emerald-300",
    hoverBorder: "hover:border-emerald-400/50",
    hoverShadow: "hover:shadow-[0_14px_30px_-8px_rgba(52,211,153,0.35)]",
  },
  {
    name: "Supabase / Firebase",
    icon: "database",
    badgeBg: "bg-amber-500/20 border-amber-400/30",
    iconColor: "text-amber-300",
    hoverBorder: "hover:border-amber-400/50",
    hoverShadow: "hover:shadow-[0_14px_30px_-8px_rgba(251,191,36,0.35)]",
  },
  {
    name: "Notion",
    icon: "description",
    badgeBg: "bg-violet-500/20 border-violet-400/30",
    iconColor: "text-violet-300",
    hoverBorder: "hover:border-violet-400/50",
    hoverShadow: "hover:shadow-[0_14px_30px_-8px_rgba(167,139,250,0.35)]",
  },
  {
    name: "Make",
    icon: "hub",
    badgeBg: "bg-fuchsia-500/20 border-fuchsia-400/30",
    iconColor: "text-fuchsia-300",
    hoverBorder: "hover:border-fuchsia-400/50",
    hoverShadow: "hover:shadow-[0_14px_30px_-8px_rgba(232,121,249,0.35)]",
  },
  {
    name: "n8n",
    icon: "workflow",
    badgeBg: "bg-rose-500/20 border-rose-400/30",
    iconColor: "text-rose-300",
    hoverBorder: "hover:border-rose-400/50",
    hoverShadow: "hover:shadow-[0_14px_30px_-8px_rgba(251,113,133,0.35)]",
  },
  {
    name: "IA (Gemini Studio)",
    icon: "auto_awesome",
    badgeBg: "bg-[#F05A28]/25 border-[#F05A28]/40",
    iconColor: "text-orange-300",
    hoverBorder: "hover:border-[#F05A28]/60",
    hoverShadow: "hover:shadow-[0_14px_30px_-8px_rgba(240,90,40,0.45)]",
  },
];

export default function PortalAccesoPage() {
  const router = useRouter();

  const [selectedRole, setSelectedRole] = useState<AdminRole>("superadmin");
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [nameInput, setNameInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [accessCodeInput, setAccessCodeInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [spotlight, setSpotlight] = useState({ x: 35, y: 40 });

  function handleRoleChange(role: AdminRole) {
    setSelectedRole(role);
    if (role === "superadmin") {
      setAuthMode("login");
    }
    setError(null);
  }

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setSpotlight({ x, y });
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const email = emailInput.trim();
    const password = passwordInput;

    try {
      if (selectedRole === "lider" && authMode === "register") {
        const codeCheck = await validateLeaderRegistrationCode(accessCodeInput);
        if (!codeCheck.valid) {
          setError(codeCheck.message);
          setLoading(false);
          return;
        }

        let fbReg = await registerAdminWithFirebase(
          email,
          password,
          nameInput.trim() || email.split("@")[0] || "Supervisor",
        );
        if (
          (!fbReg.success || !fbReg.idToken) &&
          fbReg.code === "auth/email-already-in-use" &&
          email.trim().toLowerCase() !== "superadmin@gmail.com"
        ) {
          // Recuperación para líderes cuya cuenta Firebase existía de un registro previo sin guardar en Supabase
          const existingCheck = await signInAdminWithFirebase(email, password);
          if (existingCheck.success && existingCheck.idToken) {
            fbReg = existingCheck;
          }
        }
        if (!fbReg.success || !fbReg.idToken) {
          setError(fbReg.message || "No se pudo registrar la cuenta.");
          setLoading(false);
          return;
        }

        const regRes = await registerLeaderWithCodeAction({
          idToken: fbReg.idToken,
          name: nameInput.trim() || email.split("@")[0] || "Supervisor",
          accessCode: accessCodeInput,
        });
        if (!regRes.success || !regRes.redirectTo) {
          await signOutFirebase();
          setError(regRes.message);
          setLoading(false);
          return;
        }

        if (typeof window !== "undefined") {
          window.localStorage.setItem(
            "deinsa_admin_current_user_email",
            email.trim().toLowerCase()
          );
          window.localStorage.removeItem("deinsa_lap_current_user_id");
          window.localStorage.removeItem("deinsa_lap_current_user_email");
        }
        await AdminStateService.syncFromServer();
        router.push(regRes.redirectTo);
        router.refresh();
        return;
      }

      const fbResult = await signInAdminWithFirebase(email, password);
      if (!fbResult.success || !fbResult.idToken) {
        setError(fbResult.message || "Credenciales no válidas.");
        setLoading(false);
        return;
      }

      const sessionRes = await verifyAndCreateAdminSession({
        idToken: fbResult.idToken,
        requestedRole: selectedRole,
      });

      if (!sessionRes.success || !sessionRes.redirectTo) {
        await signOutFirebase();
        setError(sessionRes.message);
        setLoading(false);
        return;
      }

      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          "deinsa_admin_current_user_email",
          email.trim().toLowerCase()
        );
        window.localStorage.removeItem("deinsa_lap_current_user_id");
        window.localStorage.removeItem("deinsa_lap_current_user_email");
      }
      await AdminStateService.syncFromServer();
      router.push(sessionRes.redirectTo);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error de comunicación con el servicio de autenticación."
      );
    } finally {
      setLoading(false);
    }
  }

  const isSuperAdmin = selectedRole === "superadmin";

  return (
    <div
      onMouseMove={handleMouseMove}
      className="relative min-h-screen w-full overflow-hidden bg-[#090A0F] text-white flex flex-col lg:flex-row select-none"
    >
      {/* Lienzo interactivo con hexágonos, diamantes y constelaciones reactivas */}
      <PortalAmbientCanvas activeRole={selectedRole} />

      {/* Spotlight reactivo al cursor */}
      <div
        className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-500"
        style={{
          background: isSuperAdmin
            ? `radial-gradient(640px circle at ${spotlight.x}% ${spotlight.y}%, rgba(240, 90, 40, 0.14), transparent 65%)`
            : `radial-gradient(640px circle at ${spotlight.x}% ${spotlight.y}%, rgba(255, 255, 255, 0.08), transparent 65%)`,
        }}
      />

      {/* Orbes de luz ambiental multicolor */}
      <div
        className={`pointer-events-none fixed -top-44 -left-44 h-[620px] w-[620px] rounded-full blur-[150px] portal-pulse-glow transition-colors duration-700 ${
          isSuperAdmin ? "bg-[#F05A28]/22" : "bg-neutral-400/15"
        }`}
      />
      <div
        className="pointer-events-none fixed top-1/2 -right-44 h-[600px] w-[600px] rounded-full bg-sky-500/18 blur-[150px] portal-pulse-glow"
        style={{ animationDelay: "1.8s" }}
      />
      <div
        className="pointer-events-none fixed -bottom-44 left-1/3 h-[540px] w-[540px] rounded-full bg-violet-600/18 blur-[140px] portal-pulse-glow"
        style={{ animationDelay: "3.1s" }}
      />

      {/* Cuadrícula isométrica arquitectónica */}
      <div
        className="pointer-events-none fixed inset-0 z-0 opacity-[0.045]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.9) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.9) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      {/* Formas geométricas flotantes decorativas (hexágonos & diamantes SVG) */}
      <div className="pointer-events-none fixed top-24 right-[44%] z-0 hidden xl:block portal-float-slow opacity-45">
        <svg width="74" height="74" viewBox="0 0 80 80" fill="none">
          <polygon
            points="40,4 72,22 72,58 40,76 8,58 8,22"
            stroke="url(#hexGradA)"
            strokeWidth="1.5"
            fill="rgba(240,90,40,0.05)"
          />
          <defs>
            <linearGradient id="hexGradA" x1="0" y1="0" x2="80" y2="80">
              <stop offset="0%" stopColor="#F05A28" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <div className="pointer-events-none fixed bottom-20 right-12 z-0 hidden lg:block portal-float-alt opacity-55">
        <svg width="96" height="96" viewBox="0 0 96 96" fill="none">
          <polygon
            points="48,6 88,48 48,90 8,48"
            stroke="url(#diaGradB)"
            strokeWidth="1.4"
            fill="rgba(56,189,248,0.05)"
          />
          <polygon
            points="48,20 74,48 48,76 22,48"
            stroke="rgba(255,255,255,0.14)"
            strokeWidth="1"
          />
          <defs>
            <linearGradient id="diaGradB" x1="0" y1="0" x2="96" y2="96">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#A78BFA" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Órbitas cinéticas inferiores del panel izquierdo */}
      <div className="pointer-events-none fixed -bottom-32 left-[24%] z-0 hidden lg:block h-[360px] w-[360px] portal-orbit-slow opacity-60">
        <div
          className={`h-full w-full rounded-full border transition-colors duration-700 ${
            isSuperAdmin ? "border-[#F05A28]/25" : "border-sky-400/25"
          }`}
        />
        <span
          className={`absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full transition-colors duration-700 ${
            isSuperAdmin
              ? "bg-[#F05A28] shadow-[0_0_18px_#F05A28]"
              : "bg-sky-400 shadow-[0_0_18px_#38BDF8]"
          }`}
        />
      </div>
      <div className="pointer-events-none fixed -bottom-48 left-[18%] z-0 hidden lg:block h-[520px] w-[520px] portal-orbit-reverse opacity-45">
        <div className="h-full w-full rounded-full border border-dashed border-indigo-400/25" />
        <span className="absolute top-1/2 -left-1 h-2 w-2 -translate-y-1/2 rounded-full bg-emerald-400 shadow-[0_0_12px_#34D399]" />
      </div>

      {/* Panel Izquierdo: Escaparate Ejecutivo de Alta Fidelidad */}
      <aside className="relative z-10 hidden lg:flex lg:w-1/2 xl:w-[56%] flex-col justify-between p-11 xl:p-14 border-r border-white/10 backdrop-blur-[2px]">
        {/* Cabecera: Logo oficial Deinsa Global + SUPERADMIN · R&D */}
        <div
          className="flex items-center justify-between gap-4 portal-fade-up"
          style={{ animationDelay: "0.02s" }}
        >
          <Link
            href="/login"
            className="group inline-flex flex-col items-start gap-2 focus:outline-none"
          >
            <Image
              src="/deinsa logo.svg"
              alt="Deinsa Global"
              width={165}
              height={62}
              className="h-10 w-auto object-contain object-left invert drop-shadow-[0_4px_14px_rgba(255,255,255,0.16)] transition-transform duration-300 group-hover:scale-[1.04]"
              priority
            />
            <div className="inline-flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#F05A28] opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#F05A28]" />
              </span>
              <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-orange-400">
                SUPERADMIN · R&amp;D
              </span>
            </div>
          </Link>

          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-1.5 text-xs font-semibold text-neutral-100 backdrop-blur-xl shadow-[0_12px_30px_-8px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.15)]">
            <MaterialIcon name="verified_user" size={14} className="text-orange-400" />
            <span>Centro de Mando · R&amp;D</span>
          </div>
        </div>

        {/* Contenido Central */}
        <div className="my-auto py-6 max-w-2xl">
          <div
            className="portal-fade-up inline-flex items-center gap-2 rounded-full border border-orange-500/35 bg-orange-500/15 px-3.5 py-1 text-xs font-bold text-orange-300 shadow-[0_0_28px_-6px_rgba(240,90,40,0.55)]"
            style={{ animationDelay: "0.08s" }}
          >
            <MaterialIcon name="auto_awesome" size={14} filled />
            <span>LEADERSHIP ACCELERATION PROGRAM</span>
          </div>

          <h1
            className="portal-fade-up mt-4 text-3xl xl:text-[46px] font-extrabold tracking-tight text-white leading-[1.12] drop-shadow-[0_6px_24px_rgba(0,0,0,0.6)]"
            style={{ animationDelay: "0.14s" }}
          >
            Un solo acceso para{" "}
            <span className="bg-gradient-to-r from-orange-300 via-[#F05A28] to-amber-300 bg-clip-text text-transparent">
              supervisores y administración.
            </span>
          </h1>

          <p
            className="portal-fade-up mt-4 text-sm xl:text-[15px] leading-relaxed text-neutral-300 max-w-xl"
            style={{ animationDelay: "0.2s" }}
          >
            Control integral de los 8 módulos técnicos, insignias oficiales, tablero de proyectos R&amp;D en producción y certificación final con ID único.
          </p>

          {/* 8 Chips Tecnológicos con Iconos, Colores Propios y Sombras */}
          <div
            className="portal-fade-up mt-6 flex flex-wrap gap-2.5"
            style={{ animationDelay: "0.26s" }}
          >
            {TECH_CHIPS.map((tech) => (
              <div
                key={tech.name}
                className={`group flex items-center gap-2 rounded-2xl border border-white/12 bg-white/[0.05] px-3 py-2 text-xs font-semibold text-neutral-200 backdrop-blur-md shadow-[0_12px_26px_-10px_rgba(0,0,0,0.85)] transition-all duration-300 hover:-translate-y-1 hover:bg-white/[0.09] hover:text-white ${tech.hoverBorder} ${tech.hoverShadow}`}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-lg border ${tech.badgeBg} ${tech.iconColor} transition-transform duration-300 group-hover:scale-110`}
                >
                  <MaterialIcon name={tech.icon} size={13} />
                </span>
                <span>{tech.name}</span>
              </div>
            ))}
          </div>

          {/* 2 Tarjetas Glassmórficas con Sombras Profundas */}
          <div
            className="portal-fade-up mt-6 grid grid-cols-2 gap-3.5"
            style={{ animationDelay: "0.32s" }}
          >
            <div className="group flex items-start gap-3.5 rounded-2xl border border-white/12 bg-white/[0.05] p-4 backdrop-blur-xl shadow-[0_22px_45px_-15px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-300 hover:-translate-y-1 hover:border-orange-500/40 hover:bg-white/[0.08] hover:shadow-[0_24px_50px_-14px_rgba(240,90,40,0.28)]">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-orange-500/35 bg-orange-500/20 text-orange-300 shadow-[0_0_20px_-4px_rgba(240,90,40,0.5)] transition-transform duration-300 group-hover:scale-110">
                <MaterialIcon name="manage_accounts" size={19} />
              </div>
              <div className="min-w-0">
                <h2 className="text-xs xl:text-sm font-bold text-white group-hover:text-orange-300 transition-colors">
                  Gestión de Sectores
                </h2>
                <p className="text-[11px] text-neutral-400 mt-0.5 leading-relaxed">
                  Asigna pasantes, edita módulos y aprueba entregables en tiempo real.
                </p>
              </div>
            </div>

            <div className="group flex items-start gap-3.5 rounded-2xl border border-white/12 bg-white/[0.05] p-4 backdrop-blur-xl shadow-[0_22px_45px_-15px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-300 hover:-translate-y-1 hover:border-sky-400/40 hover:bg-white/[0.08] hover:shadow-[0_24px_50px_-14px_rgba(56,189,248,0.28)]">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-400/35 bg-sky-500/20 text-sky-300 shadow-[0_0_20px_-4px_rgba(56,189,248,0.5)] transition-transform duration-300 group-hover:scale-110">
                <MaterialIcon name="verified_user" size={19} filled />
              </div>
              <div className="min-w-0">
                <h2 className="text-xs xl:text-sm font-bold text-white group-hover:text-sky-300 transition-colors">
                  Auditoría &amp; Control
                </h2>
                <p className="text-[11px] text-neutral-400 mt-0.5 leading-relaxed">
                  Verificación real en Firebase Auth, permisos por rol y sesión protegida.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Pie Institucional */}
        <div
          className="portal-fade-up flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5 text-xs text-neutral-400"
          style={{ animationDelay: "0.38s" }}
        >
          <p>Tus datos están protegidos bajo las políticas de seguridad de Deinsa Global.</p>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-300 shadow-[0_8px_20px_-6px_rgba(16,185,129,0.35)]">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>Firebase Auth · En línea</span>
          </div>
        </div>
      </aside>

      {/* Panel Derecho: Tarjeta Flotante con Sombras Profundas y Colores Reactivos */}
      <main className="relative z-10 flex flex-1 flex-col justify-center items-center px-4 py-10 sm:px-8 lg:px-10">
        <div className="relative w-full max-w-[445px]">
          {/* Halo luminoso dinámico detrás de la tarjeta */}
          <div
            className={`pointer-events-none absolute -inset-3 rounded-[36px] blur-2xl transition-all duration-700 ${
              isSuperAdmin
                ? "bg-gradient-to-br from-[#F05A28]/30 via-amber-500/15 to-violet-600/20"
                : "bg-gradient-to-br from-neutral-500/25 via-neutral-800/20 to-orange-500/15"
            }`}
          />

          <div className="portal-card-enter relative overflow-hidden rounded-[28px] border border-[#EAE3D7] bg-[#FAF7F2] p-7 sm:p-9 text-[#121316] shadow-[0_38px_90px_-15px_rgba(0,0,0,0.82),0_16px_38px_-12px_rgba(240,90,40,0.28)]">
            {/* Barra superior luminosa reactiva al rol */}
            <div
              className={`pointer-events-none absolute top-0 left-0 right-0 h-[4px] transition-all duration-500 ${
                isSuperAdmin
                  ? "bg-gradient-to-r from-[#F05A28]/20 via-[#F05A28] to-amber-400/60"
                  : "bg-gradient-to-r from-neutral-400/30 via-[#16171C] to-neutral-500/40"
              }`}
            />

            {/* Logo móvil */}
            <div className="flex lg:hidden flex-col items-center justify-center mb-5 gap-1.5">
              <Link href="/login" className="focus:outline-none">
                <Image
                  src="/deinsa logo.svg"
                  alt="Deinsa Global"
                  width={142}
                  height={50}
                  className="h-8 w-auto object-contain"
                  priority
                />
              </Link>
              <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#F05A28]">
                SUPERADMIN · R&amp;D
              </span>
            </div>

            {/* Badge superior */}
            <div
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] shadow-xs transition-colors duration-300 ${
                isSuperAdmin
                  ? "border-[#F05A28]/30 bg-[#F05A28]/10 text-[#E04D1B]"
                  : "border-[#16171C]/25 bg-[#16171C]/8 text-[#16171C]"
              }`}
            >
              <MaterialIcon name="verified_user" size={12} />
              <span>SUPERADMIN · R&amp;D · DEINSA GLOBAL</span>
            </div>

            <h2 className="mt-3 text-2xl sm:text-[29px] font-extrabold tracking-tight text-[#121316]">
              Bienvenida de vuelta.
            </h2>
            <p className="mt-1 text-xs sm:text-[13px] text-[#6C707A] leading-relaxed">
              Elige tu tipo de acceso para entrar a tu espacio.
            </p>

            {/* Selector deslizante SOLO Supervisor y Super Admin */}
            <div
              role="tablist"
              aria-label="Selector de rol administrativo"
              className="relative mt-5 grid grid-cols-2 rounded-2xl border border-[#DFD8CA] bg-[#EDE8DD] p-1.5 shadow-inner"
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 w-[calc(50%-6px)] rounded-xl bg-gradient-to-r from-[#14151A] to-[#23252D] shadow-[0_10px_24px_-6px_rgba(0,0,0,0.55)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isSuperAdmin ? "translate-x-full" : "translate-x-0"
                }`}
              />

              <button
                type="button"
                role="tab"
                aria-selected={!isSuperAdmin}
                onClick={() => handleRoleChange("lider")}
                className={`relative z-10 flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-colors duration-200 cursor-pointer ${
                  !isSuperAdmin
                    ? "text-white"
                    : "text-[#5C6069] hover:text-[#121316]"
                }`}
              >
                <MaterialIcon name="manage_accounts" size={15} />
                <span>Supervisor</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={isSuperAdmin}
                onClick={() => handleRoleChange("superadmin")}
                className={`relative z-10 flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-colors duration-200 cursor-pointer ${
                  isSuperAdmin
                    ? "text-white"
                    : "text-[#5C6069] hover:text-[#121316]"
                }`}
              >
                <MaterialIcon name="admin_panel_settings" size={15} />
                <span>Super Admin</span>
              </button>
            </div>

            {/* Aviso contextual animado */}
            <div
              key={selectedRole}
              className={`portal-slide-fade mt-4 flex items-start gap-2.5 rounded-2xl border p-3.5 text-[11px] leading-relaxed shadow-[0_10px_24px_-14px_rgba(0,0,0,0.2)] ${
                isSuperAdmin
                  ? "border-orange-200/90 bg-gradient-to-br from-[#FFF6F0] to-[#FDECE2] text-[#7C361D]"
                  : "border-[#DCD5C7] bg-gradient-to-br from-[#F4F1EA] to-[#EAE4D8] text-[#1D1E23]"
              }`}
            >
              <MaterialIcon
                name={isSuperAdmin ? "verified_user" : "manage_accounts"}
                size={16}
                className={`mt-0.5 shrink-0 ${
                  isSuperAdmin ? "text-[#F05A28]" : "text-[#16171C]"
                }`}
              />
              {isSuperAdmin ? (
                <p>
                  <strong className="font-bold">Acceso restringido.</strong> El panel Super Admin valida credenciales reales en Firebase y queda registrado en la bitácora de auditoría.
                </p>
              ) : (
                <p>
                  <strong className="font-bold">Acceso de Supervisor.</strong> Gestiona el avance de pasantes de tu sector, asigna departamentos y revisa entregas.
                </p>
              )}
            </div>

            {/* Toggle Iniciar Sesión / Registrarse SOLO en Supervisor */}
            {!isSuperAdmin && (
              <div className="mt-4 flex items-center justify-between rounded-2xl border border-[#DFD8CA] bg-[#EDE8DD]/70 p-1 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("login");
                    setError(null);
                  }}
                  className={`flex-1 rounded-xl py-1.5 transition cursor-pointer ${
                    authMode === "login"
                      ? "bg-[#16171C] text-white shadow-xs"
                      : "text-[#5C6069] hover:text-[#121316]"
                  }`}
                >
                  Ya tengo cuenta
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("register");
                    setError(null);
                  }}
                  className={`flex-1 rounded-xl py-1.5 transition cursor-pointer ${
                    authMode === "register"
                      ? "bg-[#16171C] text-white shadow-xs"
                      : "text-[#5C6069] hover:text-[#121316]"
                  }`}
                >
                  Registrarme como Líder
                </button>
              </div>
            )}

            {/* Formulario */}
            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              {!isSuperAdmin && authMode === "register" && (
                <div>
                  <label
                    htmlFor="portal-name"
                    className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-[#121316]"
                  >
                    Nombre Completo
                  </label>
                  <input
                    id="portal-name"
                    type="text"
                    required
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="Ej: Andrea Morales"
                    className="w-full rounded-2xl border border-[#E2DBCE] bg-white py-2.5 px-4 text-sm text-[#121316] placeholder:text-neutral-400 shadow-[0_6px_16px_-10px_rgba(0,0,0,0.14)] outline-none transition-all duration-200 focus:border-[#F05A28] focus:ring-4 focus:ring-[#F05A28]/15"
                  />
                </div>
              )}
              <div>
                <label
                  htmlFor="portal-email"
                  className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-[#121316]"
                >
                  Correo Electrónico
                </label>
                <div className="group/input relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 transition-colors group-focus-within/input:text-[#F05A28]">
                    <MaterialIcon name="mail" size={17} />
                  </span>
                  <input
                    id="portal-email"
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    autoComplete="email"
                    placeholder={
                      isSuperAdmin ? "superadmin@gmail.com" : "supervisor@gmail.com"
                    }
                    className="w-full rounded-2xl border border-[#E2DBCE] bg-white py-2.5 pl-10 pr-4 text-sm text-[#121316] placeholder:text-neutral-400 shadow-[0_6px_16px_-10px_rgba(0,0,0,0.14)] outline-none transition-all duration-200 focus:border-[#F05A28] focus:ring-4 focus:ring-[#F05A28]/15"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="portal-password"
                    className="block text-[10px] font-bold uppercase tracking-wider text-[#121316]"
                  >
                    Contraseña
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-[11px] font-semibold text-[#F05A28] hover:text-[#E04D1B] transition-colors"
                  >
                    ¿Olvidaste tu contraseña?
                  </Link>
                </div>
                <div className="group/input relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 transition-colors group-focus-within/input:text-[#F05A28]">
                    <MaterialIcon name="lock" size={17} />
                  </span>
                  <input
                    id="portal-password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className="w-full rounded-2xl border border-[#E2DBCE] bg-white py-2.5 pl-10 pr-10 text-sm text-[#121316] placeholder:text-neutral-400 shadow-[0_6px_16px_-10px_rgba(0,0,0,0.14)] outline-none transition-all duration-200 focus:border-[#F05A28] focus:ring-4 focus:ring-[#F05A28]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-xl p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 transition-colors cursor-pointer"
                    aria-label={showPassword ? "Ocultar contraseña" : "Ver contraseña"}
                  >
                    <MaterialIcon
                      name={showPassword ? "visibility_off" : "visibility"}
                      size={18}
                    />
                  </button>
                </div>
              </div>

              {!isSuperAdmin && authMode === "register" && (
                <div>
                  <label
                    htmlFor="portal-leader-code"
                    className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-[#F05A28]"
                  >
                    Clave institucional de Líderes
                  </label>
                  <div className="group/input relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400">
                      <MaterialIcon name="vpn_key" size={17} />
                    </span>
                    <input
                      id="portal-leader-code"
                      type="password"
                      required
                      value={accessCodeInput}
                      onChange={(e) => setAccessCodeInput(e.target.value)}
                      placeholder="Contraseña institucional otorgada por Super Admin"
                      className="w-full rounded-2xl border border-[#F05A28]/40 bg-white py-2.5 pl-10 pr-4 text-sm text-[#121316] placeholder:text-neutral-400 shadow-[0_6px_16px_-10px_rgba(0,0,0,0.14)] outline-none transition-all duration-200 focus:border-[#F05A28] focus:ring-4 focus:ring-[#F05A28]/15"
                    />
                  </div>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="portal-shake flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700 shadow-sm"
                >
                  <MaterialIcon name="error" size={16} className="mt-0.5 shrink-0 text-red-600" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className={`group relative mt-1 flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl py-3.5 px-4 text-sm font-bold text-white transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] disabled:opacity-50 cursor-pointer ${
                  isSuperAdmin
                    ? "bg-gradient-to-r from-[#F05A28] via-[#E85220] to-[#D44415] shadow-[0_18px_36px_-10px_rgba(240,90,40,0.65)] hover:shadow-[0_22px_42px_-10px_rgba(240,90,40,0.8)]"
                    : "bg-gradient-to-r from-[#121317] via-[#1C1E26] to-[#272A34] shadow-[0_18px_36px_-10px_rgba(0,0,0,0.65)] hover:shadow-[0_22px_42px_-10px_rgba(0,0,0,0.85)]"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                />

                {loading ? (
                  <span className="relative z-10 flex items-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    <span>Verificando credenciales...</span>
                  </span>
                ) : (
                  <span className="relative z-10 flex items-center gap-2">
                    <span>
                      {isSuperAdmin
                        ? "Entrar al panel de control"
                        : authMode === "register"
                        ? "Registrarme como Supervisor"
                        : "Entrar al panel de supervisor"}
                    </span>
                    <MaterialIcon
                      name="arrow_forward"
                      size={16}
                      className="transition-transform duration-200 group-hover:translate-x-1"
                    />
                  </span>
                )}
              </button>

              {/* Garantía inferior */}
              <div className="flex items-center justify-center gap-1.5 pt-2 text-[11px] text-[#6C707A]">
                <MaterialIcon name="verified_user" size={14} className="text-emerald-600" />
                <span>Conexión verificada · Deinsa Global R&amp;D</span>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
