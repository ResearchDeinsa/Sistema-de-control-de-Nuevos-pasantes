"use client";

import React, { useEffect, useRef, useState } from "react";
import { UNIVERSES_DATA, type UniverseNode } from "@/src/services/universeData";
import { useDashboard } from "./DashboardProvider";
import { MaterialIcon } from "./MaterialIcon";
import { ModuleBadge } from "./ModuleBadge";

interface OrbitSpec {
  radius: number;
  speed: number;
  phase: number;
  tiltX: number;
  tiltZ: number;
  hasRing: boolean;
  ringTilt: number;
  moonSpeed: number;
}

const ORBIT_SPECS: OrbitSpec[] = [
  { radius: 135, speed: 0.34, phase: 0.3, tiltX: -0.22, tiltZ: -0.08, hasRing: false, ringTilt: 0, moonSpeed: 1.4 },
  { radius: 175, speed: 0.28, phase: 1.9, tiltX: 0.16, tiltZ: 0.12, hasRing: true, ringTilt: -16, moonSpeed: 1.1 },
  { radius: 215, speed: 0.24, phase: 3.4, tiltX: -0.14, tiltZ: -0.1, hasRing: false, ringTilt: 0, moonSpeed: 1.6 },
  { radius: 255, speed: 0.2, phase: 5.0, tiltX: 0.24, tiltZ: 0.08, hasRing: true, ringTilt: 18, moonSpeed: 0.9 },
  { radius: 292, speed: 0.17, phase: 0.9, tiltX: -0.18, tiltZ: 0.14, hasRing: false, ringTilt: 0, moonSpeed: 1.3 },
  { radius: 330, speed: 0.145, phase: 2.7, tiltX: 0.14, tiltZ: -0.12, hasRing: false, ringTilt: 0, moonSpeed: 1.0 },
  { radius: 368, speed: 0.125, phase: 4.3, tiltX: -0.2, tiltZ: 0.1, hasRing: true, ringTilt: -12, moonSpeed: 1.5 },
  { radius: 406, speed: 0.108, phase: 5.8, tiltX: 0.12, tiltZ: -0.14, hasRing: true, ringTilt: 14, moonSpeed: 1.2 },
];

interface StarPoint {
  x: number;
  y: number;
  z: number;
  size: number;
  twinkleOffset: number;
  color: string;
}

function createStarfield(count: number): StarPoint[] {
  const palette = ["#ffffff", "#fed7aa", "#bfdbfe", "#ddd6fe", "#a7f3d0"];
  const stars: StarPoint[] = [];
  for (let i = 0; i < count; i++) {
    // Secuencia determinista (sin Math.random en render)
    const s1 = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
    const s2 = Math.sin(i * 93.989 + 41.123) * 24634.6345;
    const s3 = Math.sin(i * 45.332 + 19.871) * 19283.4123;
    const r1 = s1 - Math.floor(s1);
    const r2 = s2 - Math.floor(s2);
    const r3 = s3 - Math.floor(s3);
    stars.push({
      x: (r1 - 0.5) * 1600,
      y: (r2 - 0.5) * 1100,
      z: r3 * 800 - 200,
      size: 0.8 + (i % 4) * 0.45,
      twinkleOffset: i * 0.65,
      color: palette[i % palette.length],
    });
  }
  return stars;
}

const STARS = createStarfield(150);

function getOrbitPoint(
  spec: OrbitSpec,
  angle: number,
  worldScale: number
): { x: number; y: number; z: number } {
  const r = spec.radius * worldScale;
  const lx = Math.cos(angle) * r;
  const lz = Math.sin(angle) * r;

  // Inclinación orbital en X
  const y1 = -lz * Math.sin(spec.tiltX);
  const z1 = lz * Math.cos(spec.tiltX);

  // Inclinación orbital en Z
  const x2 = lx * Math.cos(spec.tiltZ) - y1 * Math.sin(spec.tiltZ);
  const y2 = lx * Math.sin(spec.tiltZ) + y1 * Math.cos(spec.tiltZ);

  return { x: x2, y: y2, z: z1 };
}

function projectPoint(
  x: number,
  y: number,
  z: number,
  yaw: number,
  pitch: number,
  fov: number,
  cx: number,
  cy: number,
  zoom: number
) {
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const x1 = x * cosY - z * sinY;
  const z1 = x * sinY + z * cosY;

  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const y2 = y * cosP - z1 * sinP;
  const z2 = y * sinP + z1 * cosP;

  const safeDepth = Math.max(-fov * 0.65, z2);
  const scale = (fov / (fov + safeDepth)) * zoom;

  return {
    sx: cx + x1 * scale,
    sy: cy + y2 * scale,
    scale,
    zRot: z2,
  };
}

function PlanetSphere3D({
  universe,
  size,
  hasRing,
  ringTilt,
  isSelected,
  isCompleted,
  moonAngle,
}: {
  universe: UniverseNode;
  size: number;
  hasRing: boolean;
  ringTilt: number;
  isSelected: boolean;
  isCompleted: boolean;
  moonAngle?: number;
}) {
  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: `${size}px`, height: `${size}px` }}
    >
      {/* Anillo 3D inclinado estilo Saturno */}
      {hasRing && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[-28%] rounded-full border-2"
          style={{
            borderColor: isSelected ? "#F05A28" : `${universe.color}AA`,
            boxShadow: `0 0 18px ${universe.glow}`,
            transform: `rotateZ(${ringTilt}deg) rotateX(74deg)`,
          }}
        >
          <div
            className="absolute inset-2 rounded-full border border-white/25"
          />
        </div>
      )}

      {/* Halo exterior atmosférico */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-2 rounded-full transition-all duration-300 ${
          isSelected ? "opacity-95 scale-110" : "opacity-50 group-hover:opacity-90"
        }`}
        style={{
          background: `radial-gradient(circle, ${universe.glow} 0%, transparent 72%)`,
        }}
      />

      {/* Esfera 3D volumétrica con bandas giratorias y sombra direccional */}
      <div
        className={`relative h-full w-full overflow-hidden rounded-full bg-gradient-to-br ${
          universe.gradient
        } transition-transform duration-300 ${
          isSelected
            ? "ring-2 ring-[#F05A28] ring-offset-2 ring-offset-[#0B0D13]"
            : "group-hover:ring-2 group-hover:ring-white/55"
        }`}
        style={{
          boxShadow: isSelected
            ? `0 0 36px ${universe.glow}, inset -12px -14px 22px rgba(0,0,0,0.72), inset 8px 8px 18px rgba(255,255,255,0.35)`
            : `0 0 22px ${universe.glow}, inset -10px -12px 18px rgba(0,0,0,0.68), inset 6px 6px 14px rgba(255,255,255,0.28)`,
        }}
      >
        {/* Textura de bandas atmosféricas en rotación continua */}
        <div
          aria-hidden="true"
          className="animate-planet-spin pointer-events-none absolute inset-0 opacity-35 mix-blend-overlay"
          style={{
            backgroundImage:
              "repeating-linear-gradient(12deg, rgba(255,255,255,0.28) 0px, rgba(255,255,255,0.28) 6px, transparent 6px, transparent 14px, rgba(0,0,0,0.25) 14px, rgba(0,0,0,0.25) 20px)",
            backgroundSize: "200% 100%",
          }}
        />

        {/* Sombra esférica 3D + brillo especular Fresnel */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{
            background:
              "radial-gradient(circle at 30% 28%, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.08) 28%, transparent 55%, rgba(0,0,0,0.62) 100%)",
          }}
        />

        {/* Insignia de tecnología flotando sobre la esfera */}
        <div className="relative z-10 flex h-full w-full items-center justify-center p-2 drop-shadow-[0_4px_10px_rgba(0,0,0,0.7)]">
          <ModuleBadge moduleId={universe.moduleId} isUnlocked={true} size="sm" />
        </div>
      </div>

      {/* Satélite / Luna orbitando */}
      {typeof moonAngle === "number" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-2.5 w-2.5 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)]"
          style={{
            transform: `translate(${Math.cos(moonAngle) * (size * 0.72)}px, ${
              Math.sin(moonAngle) * (size * 0.28)
            }px)`,
          }}
        />
      )}

      {/* Indicador de módulo completado */}
      {isCompleted && (
        <div className="absolute -bottom-1 -right-1 z-20 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white ring-2 ring-[#0B0D13] shadow">
          <MaterialIcon name="check" size={12} className="text-white" />
        </div>
      )}
    </div>
  );
}

export function UniversesEcosystem() {
  const { progress, getModuleStatus } = useDashboard();
  const [selectedUniverse, setSelectedUniverse] = useState<UniverseNode>(
    UNIVERSES_DATA[0]
  );
  const [floatingUniverse, setFloatingUniverse] = useState<UniverseNode | null>(
    null
  );
  const [isPaused, setIsPaused] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [isDraggingUI, setIsDraggingUI] = useState(false);
  const [copiedCommand, setCopiedCommand] = useState(false);
  const [cameraTelemetry, setCameraTelemetry] = useState({ yaw: 14, pitch: 33 });

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sunRef = useRef<HTMLDivElement>(null);
  const planetRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Refs mutables para animación 60fps sin re-renders de React
  const camRef = useRef({
    yaw: 0.24,
    pitch: 0.58,
    targetYaw: 0.24,
    targetPitch: 0.58,
    hoverX: 0,
    hoverY: 0,
    zoom: 1,
  });
  const dragRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    movedDist: 0,
  });
  const pausedRef = useRef(false);
  const selectedIdRef = useRef(UNIVERSES_DATA[0].id);

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    selectedIdRef.current = (floatingUniverse ?? selectedUniverse).id;
  }, [floatingUniverse, selectedUniverse]);

  useEffect(() => {
    camRef.current.zoom = zoom;
  }, [zoom]);

  // Cerrar panel flotante con Escape
  useEffect(() => {
    if (!floatingUniverse) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setFloatingUniverse(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [floatingUniverse]);

  // Motor de animación 3D 60fps (Canvas de estrellas + órbitas + proyección de planetas)
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = container.clientWidth;
    let height = container.clientHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      if (!container || !canvas) return;
      width = container.clientWidth;
      height = container.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    let simTime = 0;
    let lastTs = performance.now();
    let frameCount = 0;
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      if (!pausedRef.current) {
        simTime += dt;
      }

      const cam = camRef.current;
      cam.yaw += (cam.targetYaw - cam.yaw) * 0.12;
      cam.pitch += (cam.targetPitch - cam.pitch) * 0.12;

      const effectiveYaw = cam.yaw + cam.hoverX * 0.09;
      const effectivePitch = cam.pitch + cam.hoverY * 0.06;

      const cx = width / 2;
      const cy = height / 2;
      const worldScale = Math.min(width / 920, height / 640);
      const fov = 900;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // 1. Nebulosa radial de fondo
      const nebula = ctx.createRadialGradient(
        cx + cam.hoverX * 60,
        cy + cam.hoverY * 40,
        20,
        cx,
        cy,
        Math.max(width, height) * 0.72
      );
      nebula.addColorStop(0, "rgba(240, 90, 40, 0.16)");
      nebula.addColorStop(0.42, "rgba(37, 99, 235, 0.08)");
      nebula.addColorStop(1, "rgba(11, 13, 19, 0)");
      ctx.fillStyle = nebula;
      ctx.fillRect(0, 0, width, height);

      // 2. Campo estelar 3D con parpadeo
      for (let i = 0; i < STARS.length; i++) {
        const star = STARS[i];
        const proj = projectPoint(
          star.x,
          star.y,
          star.z,
          effectiveYaw * 0.35,
          effectivePitch * 0.35,
          1000,
          cx,
          cy,
          1
        );
        if (proj.sx < -20 || proj.sx > width + 20 || proj.sy < -20 || proj.sy > height + 20) {
          continue;
        }
        const twinkle = 0.45 + 0.55 * Math.sin(now * 0.002 + star.twinkleOffset);
        ctx.globalAlpha = twinkle * Math.min(1, proj.scale * 0.85);
        ctx.fillStyle = star.color;
        ctx.beginPath();
        ctx.arc(proj.sx, proj.sy, star.size * proj.scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 3. Órbitas 3D elípticas sincronizadas con los planetas
      UNIVERSES_DATA.forEach((univ, idx) => {
        const spec = ORBIT_SPECS[idx % ORBIT_SPECS.length];
        const isSel = selectedIdRef.current === univ.id;
        ctx.beginPath();
        const steps = 72;
        for (let s = 0; s <= steps; s++) {
          const a = (s / steps) * Math.PI * 2;
          const pt = getOrbitPoint(spec, a, worldScale);
          const pr = projectPoint(
            pt.x,
            pt.y,
            pt.z,
            effectiveYaw,
            effectivePitch,
            fov,
            cx,
            cy,
            cam.zoom
          );
          if (s === 0) ctx.moveTo(pr.sx, pr.sy);
          else ctx.lineTo(pr.sx, pr.sy);
        }
        ctx.closePath();

        if (isSel) {
          ctx.strokeStyle = "rgba(240, 90, 40, 0.72)";
          ctx.lineWidth = 1.8;
        } else {
          ctx.strokeStyle = "rgba(255,255,255,0.16)";
          ctx.lineWidth = 1;
        }
        ctx.stroke();
      });

      // 4. Núcleo central (Sol R&D)
      if (sunRef.current) {
        const sunProj = projectPoint(
          0,
          0,
          0,
          effectiveYaw,
          effectivePitch,
          fov,
          cx,
          cy,
          cam.zoom
        );
        sunRef.current.style.transform = `translate3d(${sunProj.sx}px, ${sunProj.sy}px, 0) translate(-50%, -50%) scale(${sunProj.scale.toFixed(
          3
        )})`;
        sunRef.current.style.zIndex = "1000";
      }

      // 5. Proyección 3D en vivo de cada planeta DOM
      UNIVERSES_DATA.forEach((univ, idx) => {
        const el = planetRefs.current[univ.id];
        if (!el) return;
        const spec = ORBIT_SPECS[idx % ORBIT_SPECS.length];
        const angle = spec.phase + simTime * spec.speed;
        const pt = getOrbitPoint(spec, angle, worldScale);
        const proj = projectPoint(
          pt.x,
          pt.y,
          pt.z,
          effectiveYaw,
          effectivePitch,
          fov,
          cx,
          cy,
          cam.zoom
        );

        const depthFactor = Math.max(0.55, Math.min(1.35, proj.scale));
        const depthOpacity = Math.max(0.52, Math.min(1, 0.48 + proj.scale * 0.52));

        el.style.transform = `translate3d(${proj.sx.toFixed(1)}px, ${proj.sy.toFixed(
          1
        )}px, 0) translate(-50%, -50%) scale(${depthFactor.toFixed(3)})`;
        el.style.zIndex = String(Math.round(1000 - proj.zRot));
        el.style.opacity = depthOpacity.toFixed(2);
      });

      frameCount++;
      if (frameCount % 10 === 0) {
        setCameraTelemetry({
          yaw: Math.round(((effectiveYaw * 180) / Math.PI) % 360),
          pitch: Math.round((effectivePitch * 180) / Math.PI),
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    // Evitar iniciar arrastre si se presiona un botón de control HUD
    if ((e.target as HTMLElement).closest("[data-hud-control='true']")) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      movedDist: 0,
    };
    setIsDraggingUI(true);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const container = containerRef.current;
    if (container) {
      const rect = container.getBoundingClientRect();
      camRef.current.hoverX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      camRef.current.hoverY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    }

    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.movedDist += Math.hypot(dx, dy);
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;

    camRef.current.targetYaw += dx * 0.007;
    camRef.current.targetPitch = Math.max(
      -1.15,
      Math.min(1.15, camRef.current.targetPitch + dy * 0.007)
    );
  }

  function handlePointerUp() {
    dragRef.current.active = false;
    setIsDraggingUI(false);
  }

  function handleSelectPlanet(univ: UniverseNode) {
    if (dragRef.current.movedDist > 8) return;
    setSelectedUniverse(univ);
    setFloatingUniverse(univ);
    setCopiedCommand(false);
  }

  function handleResetCamera() {
    camRef.current.targetYaw = 0.24;
    camRef.current.targetPitch = 0.58;
    setZoom(1);
  }

  function navigateFloatingPlanet(direction: -1 | 1) {
    if (!floatingUniverse) return;
    const pool = UNIVERSES_DATA;
    const idx = pool.findIndex((u) => u.id === floatingUniverse.id);
    const nextIdx = (idx + direction + pool.length) % pool.length;
    const next = pool[nextIdx];
    setSelectedUniverse(next);
    setFloatingUniverse(next);
    setCopiedCommand(false);
  }

  async function handleCopyCommand(cmd: string) {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCommand(true);
      setTimeout(() => setCopiedCommand(false), 2000);
    } catch {
      // Sin acceso al portapapeles
    }
  }

  const activeModalStatus = floatingUniverse
    ? getModuleStatus(floatingUniverse.moduleId)
    : "unlocked";

  return (
    <div className="pb-4">
      {/* Canvas Espacial 3D Interactivo */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={`relative min-h-[660px] lg:h-[calc(100vh-5rem)] w-full overflow-hidden rounded-3xl border border-neutral-800 bg-gradient-to-b from-[#07090F] via-[#0D101A] to-[#131622] shadow-2xl select-none ${
          isDraggingUI ? "cursor-grabbing" : "cursor-grab"
        }`}
        style={{ perspective: "1200px", touchAction: "none" }}
      >
        {/* Canvas 3D de estrellas y órbitas */}
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 h-full w-full"
        />

        {/* Controles HUD superiores de cámara 3D */}
        <div
          data-hud-control="true"
          className="absolute top-4 left-4 right-4 z-[1500] flex flex-wrap items-center justify-between gap-2 pointer-events-none"
        >
          <div className="pointer-events-auto inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-[#12141B]/80 px-3.5 py-2 text-[11px] font-semibold text-neutral-300 backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-[#F05A28] animate-pulse" />
            <span>Arrastra para rotar en 3D · Haz clic en un mundo</span>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border border-white/10 bg-[#12141B]/85 p-1.5 backdrop-blur-md">
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              title={isPaused ? "Reanudar órbita" : "Pausar órbita"}
              className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-bold text-neutral-200 hover:bg-white/10 transition-colors cursor-pointer"
            >
              <MaterialIcon name={isPaused ? "play_arrow" : "pause"} size={14} />
              <span className="hidden sm:inline">{isPaused ? "Reanudar" : "Pausar"}</span>
            </button>
            <div className="h-4 w-px bg-white/10" />
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.72, Number((z - 0.14).toFixed(2))))}
              title="Alejar cámara"
              className="flex h-7 w-7 items-center justify-center rounded-xl text-xs font-extrabold text-neutral-200 hover:bg-white/10 cursor-pointer"
            >
              −
            </button>
            <span className="min-w-[42px] text-center font-mono text-[11px] font-bold text-neutral-300">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.45, Number((z + 0.14).toFixed(2))))}
              title="Acercar cámara"
              className="flex h-7 w-7 items-center justify-center rounded-xl text-xs font-extrabold text-neutral-200 hover:bg-white/10 cursor-pointer"
            >
              +
            </button>
            <div className="h-4 w-px bg-white/10" />
            <button
              type="button"
              onClick={handleResetCamera}
              title="Restablecer vista 3D"
              className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold text-neutral-200 hover:bg-white/10 transition-colors cursor-pointer"
            >
              <MaterialIcon name="refresh" size={14} />
              <span className="hidden sm:inline">Centrar</span>
            </button>
          </div>
        </div>

        {/* Núcleo Solar Central 3D (Deinsa R&D Core) */}
        <div
          ref={sunRef}
          className="pointer-events-none absolute top-0 left-0"
          style={{ willChange: "transform" }}
        >
          <div className="relative flex h-24 w-24 items-center justify-center">
            <div className="animate-corona-pulse absolute -inset-7 rounded-full bg-gradient-to-tr from-[#F05A28]/35 via-amber-500/20 to-transparent blur-xl" />
            <div
              className="absolute -inset-4 rounded-full border border-amber-400/25"
              style={{ transform: "rotateX(70deg) rotateZ(12deg)" }}
            />
            <div
              className="relative flex h-20 w-20 flex-col items-center justify-center rounded-full bg-gradient-to-br from-amber-300 via-[#F05A28] to-orange-900 shadow-[0_0_55px_rgba(240,90,40,0.8)]"
              style={{
                boxShadow:
                  "0 0 55px rgba(240, 90, 40, 0.75), inset -8px -10px 18px rgba(124, 45, 18, 0.8), inset 6px 6px 14px rgba(255, 255, 255, 0.5)",
              }}
            >
              <span className="text-[9px] font-black uppercase tracking-[0.2em] text-white drop-shadow">
                DEINSA
              </span>
              <span className="text-[11px] font-extrabold text-amber-100 drop-shadow">
                R&amp;D CORE
              </span>
            </div>
          </div>
        </div>

        {/* Los 8 Planetas 3D en órbita */}
        {UNIVERSES_DATA.map((univ, idx) => {
          const spec = ORBIT_SPECS[idx % ORBIT_SPECS.length];
          const isSelected = (floatingUniverse ?? selectedUniverse).id === univ.id;
          const isCompleted = progress.completedModuleIds.includes(univ.moduleId);

          return (
            <button
              key={univ.id}
              type="button"
              ref={(el) => {
                planetRefs.current[univ.id] = el;
              }}
              onClick={() => handleSelectPlanet(univ)}
              aria-label={`Abrir información de ${univ.technology}`}
              className="group absolute top-0 left-0 flex flex-col items-center cursor-pointer focus:outline-none"
              style={{ willChange: "transform, opacity" }}
            >
              <div className="transition-transform duration-300 group-hover:scale-115">
                <PlanetSphere3D
                  universe={univ}
                  size={univ.size}
                  hasRing={spec.hasRing}
                  ringTilt={spec.ringTilt}
                  isSelected={isSelected}
                  isCompleted={isCompleted}
                  moonAngle={spec.phase + idx * 1.3}
                />
              </div>

              <span
                className={`mt-2.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold tracking-wide backdrop-blur-md transition-all ${
                  isSelected
                    ? "bg-[#F05A28] text-white shadow-lg shadow-[#F05A28]/35"
                    : "border border-white/15 bg-[#11141D]/85 text-neutral-200 group-hover:border-[#F05A28] group-hover:text-white"
                }`}
              >
                <span>{univ.technology}</span>
              </span>
            </button>
          );
        })}

        {/* Dock inferior de acceso rápido a los mundos + telemetría 3D */}
        <div
          data-hud-control="true"
          className="absolute bottom-4 left-4 right-4 z-[1500] flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between pointer-events-none"
        >
          <div className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-white/10 bg-[#12141B]/85 p-1.5 backdrop-blur-md max-w-full">
            {UNIVERSES_DATA.map((u) => {
              const active = floatingUniverse?.id === u.id;
              const done = progress.completedModuleIds.includes(u.moduleId);
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => handleSelectPlanet(u)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition-all cursor-pointer ${
                    active
                      ? "bg-[#F05A28] text-white shadow-sm"
                      : "text-neutral-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: done ? "#10b981" : u.color }}
                  />
                  <span>{u.technology}</span>
                </button>
              );
            })}
          </div>

          <div className="pointer-events-auto hidden md:flex items-center gap-2 rounded-2xl border border-white/10 bg-[#12141B]/85 px-3 py-2 font-mono text-[11px] text-neutral-400 backdrop-blur-md shrink-0">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>
              CÁMARA 3D · YAW {cameraTelemetry.yaw}° · PITCH {cameraTelemetry.pitch}°
            </span>
          </div>
        </div>

        {/* PANEL FLOTANTE CON TODA LA INFORMACIÓN AL PRESIONAR UN MUNDO */}
        {floatingUniverse && (
          <div
            data-hud-control="true"
            onClick={() => setFloatingUniverse(null)}
            className="absolute inset-0 z-[2000] flex items-center justify-center bg-[#05070D]/65 p-3 sm:p-6 backdrop-blur-md"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label={`Información de ${floatingUniverse.technology}`}
              className="animate-float-panel-in relative flex max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-[28px] border border-white/15 bg-[#0F121B]/92 text-white shadow-[0_32px_100px_-12px_rgba(0,0,0,0.9)] backdrop-blur-2xl"
              style={{
                boxShadow: `0 32px 100px -12px rgba(0,0,0,0.9), 0 0 60px -20px ${floatingUniverse.glow}`,
              }}
            >
              {/* Resplandor superior tintado con el color del planeta */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-48 opacity-45"
                style={{
                  background: `radial-gradient(ellipse at 18% 0%, ${floatingUniverse.glow}, transparent 68%)`,
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
                style={{
                  background: `linear-gradient(90deg, transparent, ${floatingUniverse.color}, #F05A28, transparent)`,
                }}
              />

              {/* Barra superior minimalista con selector de puntos */}
              <div className="relative z-10 flex items-center justify-between gap-3 border-b border-white/10 bg-white/[0.02] px-5 py-3">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => navigateFloatingPlanet(-1)}
                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 text-xs font-bold text-neutral-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                  >
                    <MaterialIcon name="chevron_left" size={14} />
                    <span className="hidden sm:inline">Anterior</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateFloatingPlanet(1)}
                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 text-xs font-bold text-neutral-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                  >
                    <span className="hidden sm:inline">Siguiente</span>
                    <MaterialIcon name="chevron_right" size={14} />
                  </button>
                </div>

                {/* Indicador interactivo de los 8 mundos */}
                <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-white/10 bg-black/30 px-3 py-1.5">
                  {UNIVERSES_DATA.map((u) => {
                    const isCurr = u.id === floatingUniverse.id;
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => handleSelectPlanet(u)}
                        title={u.technology}
                        aria-label={`Ver ${u.technology}`}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          isCurr ? "w-6" : "w-2 opacity-45 hover:opacity-90"
                        }`}
                        style={{
                          backgroundColor: isCurr ? "#F05A28" : u.color || "#9ca3af",
                        }}
                      />
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setFloatingUniverse(null)}
                  aria-label="Cerrar panel"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-neutral-300 hover:border-red-500/40 hover:bg-red-500/20 hover:text-red-300 transition-colors cursor-pointer"
                >
                  <MaterialIcon name="close" size={15} />
                </button>
              </div>

              {/* Contenido desplazable del panel flotante */}
              <div className="relative z-10 overflow-y-auto p-5 sm:p-7 space-y-6">
                {/* Hero del planeta */}
                <div className="flex flex-col gap-5 rounded-2xl border border-white/10 bg-white/[0.03] p-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex items-center gap-4 sm:gap-5">
                    <div className="shrink-0">
                      <PlanetSphere3D
                        universe={floatingUniverse}
                        size={82}
                        hasRing={true}
                        ringTilt={-14}
                        isSelected={true}
                        isCompleted={activeModalStatus === "completed"}
                      />
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-neutral-200">
                          {floatingUniverse.codename}
                        </span>
                        <span className="rounded-full border border-[#F05A28]/35 bg-[#F05A28]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#F05A28]">
                          {floatingUniverse.category}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            activeModalStatus === "completed"
                              ? "border border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                              : "border border-white/10 bg-white/5 text-neutral-300"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              activeModalStatus === "completed"
                                ? "bg-emerald-400"
                                : "bg-[#F05A28]"
                            }`}
                          />
                          {activeModalStatus === "completed"
                            ? "Insignia Obtenida"
                            : activeModalStatus === "locked"
                            ? "Módulo Bloqueado"
                            : "Módulo Disponible"}
                        </span>
                      </div>

                      <h2 className="mt-2 text-2xl sm:text-3xl font-black tracking-tight text-white">
                        {floatingUniverse.technology}
                      </h2>
                      <p className="mt-0.5 text-xs sm:text-sm text-neutral-300">
                        {floatingUniverse.subtitle}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Bento asimétrico 12 columnas */}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                  {/* Columna izquierda (7 cols): Notas esenciales + Consejo Senior + Terminal */}
                  <div className="space-y-5 lg:col-span-7">
                    {/* Notas esenciales numeradas */}
                    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                      <div className="mb-3.5 flex items-center gap-2 text-sm font-bold text-white">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F05A28]/15 text-[#F05A28]">
                          <MaterialIcon name="menu_book" size={16} />
                        </span>
                        <span>Notas Esenciales del Módulo</span>
                      </div>
                      <ul className="space-y-2.5">
                        {floatingUniverse.coreNotes.map((note, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-3 rounded-xl border border-white/5 bg-white/[0.03] p-3 text-xs sm:text-[13px] leading-relaxed text-neutral-200"
                          >
                            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#F05A28]/20 font-mono text-[10px] font-extrabold text-[#F05A28]">
                              0{idx + 1}
                            </span>
                            <span>{note}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Consejo Senior R&D */}
                    <div className="rounded-2xl border border-purple-500/25 bg-gradient-to-br from-purple-500/10 via-white/[0.03] to-transparent p-4">
                      <div className="mb-2 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-purple-300">
                        <MaterialIcon name="military_tech" size={16} />
                        <span>Consejo Senior R&amp;D Deinsa</span>
                      </div>
                      <p className="text-xs sm:text-[13px] leading-relaxed text-neutral-200">
                        {floatingUniverse.proTip}
                      </p>
                    </div>

                    {/* Terminal snippet */}
                    {floatingUniverse.secretCommand && (
                      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#080A0F]">
                        <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-4 py-2">
                          <div className="flex items-center gap-2">
                            <span className="h-2.5 w-2.5 rounded-full bg-red-500/80" />
                            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
                            <span className="ml-2 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                              Comando recomendado
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyCommand(floatingUniverse.secretCommand!)
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-bold text-neutral-300 hover:bg-white/10 hover:text-white cursor-pointer"
                          >
                            <MaterialIcon
                              name={copiedCommand ? "check" : "content_copy"}
                              size={12}
                            />
                            {copiedCommand ? "Copiado" : "Copiar"}
                          </button>
                        </div>
                        <pre className="overflow-x-auto px-4 py-3.5 font-mono text-xs text-emerald-400">
                          <code>$ {floatingUniverse.secretCommand}</code>
                        </pre>
                      </div>
                    )}
                  </div>

                  {/* Columna derecha (5 cols): Pistas para el Quiz */}
                  <div className="lg:col-span-5">
                    <div className="h-full rounded-2xl border border-amber-500/30 bg-gradient-to-b from-amber-500/12 via-amber-500/[0.04] to-transparent p-5 space-y-3.5">
                      <div className="flex items-center justify-between border-b border-amber-500/20 pb-3">
                        <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
                          <MaterialIcon
                            name="lightbulb"
                            size={18}
                            className="text-amber-400"
                            filled
                          />
                          <span>Pistas para el Quiz</span>
                        </div>
                        <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-300">
                          {floatingUniverse.quizHints.length}/3
                        </span>
                      </div>

                      <div className="space-y-3">
                        {floatingUniverse.quizHints.map((hint, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl border border-amber-500/20 bg-black/40 p-3.5 transition-colors hover:border-amber-400/40"
                          >
                            <div className="mb-1.5 flex items-center gap-2">
                              <span className="rounded-md bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-amber-300">
                                Q{idx + 1}
                              </span>
                              <p className="text-xs font-bold text-white leading-snug">
                                {hint.questionRef}
                              </p>
                            </div>
                            <p className="text-xs leading-relaxed text-amber-200/95">
                              {hint.hint}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
