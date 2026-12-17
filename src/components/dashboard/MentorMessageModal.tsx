"use client";

import { useEffect, useRef } from "react";
import type { MentorMessage } from "@/src/services/mentorMessages";
import { MaterialIcon } from "./MaterialIcon";

interface MentorMessageModalProps {
  open: boolean;
  moduleTitle: string;
  message: MentorMessage;
  onClose: () => void;
}

export function MentorMessageModal({
  open,
  moduleTitle,
  message,
  onClose,
}: MentorMessageModalProps) {
  const botonRef = useRef<HTMLButtonElement>(null);

  // Al abrir, el foco va al botón (accesibilidad con teclado)
  useEffect(() => {
    if (open) botonRef.current?.focus();
  }, [open]);

  // Escape cierra la ventana
  useEffect(() => {
    if (!open) return;
    const alPresionar = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", alPresionar);
    return () => window.removeEventListener("keydown", alPresionar);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#121316]/60 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="mentor-titulo"
        className="w-full max-w-md rounded-3xl border border-[#EAE5DB] bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F05A28]/10 text-[#F05A28]">
          <MaterialIcon name="workspace_premium" size={26} filled />
        </div>

        <p className="mt-4 text-xs font-bold uppercase tracking-wider text-[#F05A28]">
          Módulo completado
        </p>
        <h2 id="mentor-titulo" className="mt-1 text-xl font-extrabold text-[#121316]">
          {moduleTitle}
        </h2>

        <blockquote className="mt-4 rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2] p-4 text-sm leading-relaxed text-neutral-700">
          {message.text}
        </blockquote>

        <p className="mt-3 text-xs text-neutral-500">
          <span className="font-bold text-neutral-800">{message.author}</span> · {message.role}
        </p>

        <button
          ref={botonRef}
          type="button"
          onClick={onClose}
          className="mt-5 w-full cursor-pointer rounded-xl bg-[#F05A28] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#E04D1B]"
        >
          Continuar
        </button>
      </div>
    </div>
  );
}