"use client";

import React, { useEffect, useRef } from "react";
import type { AdminRole } from "@/src/lib/auth/adminSession";

interface GeoNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  shape: "circle" | "hex" | "diamond";
  color: string;
  alpha: number;
}

interface PortalAmbientCanvasProps {
  activeRole: AdminRole;
}

export function PortalAmbientCanvas({ activeRole }: PortalAmbientCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const roleRef = useRef<AdminRole>(activeRole);

  useEffect(() => {
    roleRef.current = activeRole;
  }, [activeRole]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let animationId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    let mouseX = width * 0.35;
    let mouseY = height * 0.45;
    let pointerActive = false;

    const palette = [
      "#F05A28",
      "#FB923C",
      "#38BDF8",
      "#818CF8",
      "#34D399",
      "#F8FAFC",
    ];

    const count = Math.min(72, Math.max(32, Math.floor((width * height) / 18000)));
    const shapes: Array<"circle" | "hex" | "diamond"> = ["circle", "hex", "diamond"];

    const nodes: GeoNode[] = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.55,
      vy: (Math.random() - 0.5) * 0.55,
      size: Math.random() * 3.2 + 1.8,
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.015,
      shape: shapes[i % 5 === 0 ? 1 : i % 4 === 0 ? 2 : 0],
      color: palette[Math.floor(Math.random() * palette.length)],
      alpha: Math.random() * 0.45 + 0.22,
    }));

    function drawHexagon(
      context: CanvasRenderingContext2D,
      x: number,
      y: number,
      r: number,
      rot: number
    ) {
      context.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = rot + (i * Math.PI) / 3;
        const px = x + r * Math.cos(angle);
        const py = y + r * Math.sin(angle);
        if (i === 0) context.moveTo(px, py);
        else context.lineTo(px, py);
      }
      context.closePath();
    }

    function drawDiamond(
      context: CanvasRenderingContext2D,
      x: number,
      y: number,
      r: number,
      rot: number
    ) {
      context.beginPath();
      for (let i = 0; i < 4; i++) {
        const angle = rot + (i * Math.PI) / 2;
        const px = x + r * Math.cos(angle);
        const py = y + r * Math.sin(angle);
        if (i === 0) context.moveTo(px, py);
        else context.lineTo(px, py);
      }
      context.closePath();
    }

    function onResize() {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    }

    function onMouseMove(e: MouseEvent) {
      mouseX = e.clientX;
      mouseY = e.clientY;
      pointerActive = true;
    }

    function onMouseLeave() {
      pointerActive = false;
    }

    window.addEventListener("resize", onResize);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseleave", onMouseLeave);

    function render() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      const accentLine =
        roleRef.current === "superadmin"
          ? "rgba(240, 90, 40, "
          : "rgba(226, 232, 240, ";

      for (let i = 0; i < nodes.length; i++) {
        const p = nodes[i];

        if (!prefersReducedMotion) {
          p.x += p.vx;
          p.y += p.vy;
          p.rotation += p.vRot;

          if (p.x < -20) p.x = width + 20;
          if (p.x > width + 20) p.x = -20;
          if (p.y < -20) p.y = height + 20;
          if (p.y > height + 20) p.y = -20;

          if (pointerActive) {
            const dx = mouseX - p.x;
            const dy = mouseY - p.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 170 && dist > 1) {
              const force = (170 - dist) / 170;
              p.x -= (dx / dist) * force * 0.9;
              p.y -= (dy / dist) * force * 0.9;
            }
          }
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.1;

        if (p.shape === "hex") {
          drawHexagon(ctx, p.x, p.y, p.size * 1.9, p.rotation);
          ctx.stroke();
        } else if (p.shape === "diamond") {
          drawDiamond(ctx, p.x, p.y, p.size * 1.6, p.rotation);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.75, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        for (let j = i + 1; j < nodes.length; j++) {
          const q = nodes[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 135) {
            const opacity = (1 - dist / 135) * 0.14;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = `rgba(148, 163, 184, ${opacity})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }

        if (pointerActive) {
          const dx = mouseX - p.x;
          const dy = mouseY - p.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 190) {
            const opacity = (1 - dist / 190) * 0.32;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(mouseX, mouseY);
            ctx.strokeStyle = `${accentLine}${opacity})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }

      if (!prefersReducedMotion) {
        animationId = requestAnimationFrame(render);
      }
    }

    render();

    return () => {
      if (animationId) cancelAnimationFrame(animationId);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseleave", onMouseLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
