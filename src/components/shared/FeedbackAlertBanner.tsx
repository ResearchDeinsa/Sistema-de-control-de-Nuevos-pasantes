"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import { AdminStateService } from "@/src/services/adminStateService";
import type { PlatformFeedbackItem } from "@/src/services/adminTypes";

interface FeedbackAlertBannerProps {
  userName: string;
  targetHref: string;
}

export function FeedbackAlertBanner({
  userName,
  targetHref,
}: FeedbackAlertBannerProps) {
  const [pending, setPending] = useState<PlatformFeedbackItem[]>([]);

  useEffect(() => {
    const sync = () => {
      setPending(
        AdminStateService.getPlatformFeedbacks().filter(
          (f) => f.alertPendingApproval
        )
      );
    };
    const t = window.setTimeout(sync, 0);
    const unsub = AdminStateService.subscribeLiveState(sync, 1800);
    return () => {
      window.clearTimeout(t);
      unsub();
    };
  }, []);

  if (pending.length === 0) return null;

  const latest = pending[0];
  const extra = pending.length - 1;

  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F05A28]/40 bg-[#131418] px-4 py-3 text-white shadow-lg"
    >
      <div className="flex items-center gap-3 min-w-0">
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#F05A28] px-3 py-1 text-[10px] font-black uppercase tracking-wider text-white">
          <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
          NUEVO FEEDBACK{extra > 0 ? ` (+${extra})` : ""}
        </span>
        <div className="min-w-0">
          <p className="truncate text-xs sm:text-sm font-extrabold">
            Llegó un reporte en Feedback de la plataforma: {latest.title}
          </p>
          <p className="truncate text-[11px] text-neutral-300">
            Enviado por {latest.authorName} · Sección: {latest.affectedArea}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <Link
          href={targetHref}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20 transition-colors"
        >
          <MaterialIcon name="forum" size={14} />
          <span>Ir a Respuestas</span>
        </Link>
        <button
          type="button"
          onClick={() =>
            AdminStateService.approvePlatformFeedbackAlert(
              latest.id,
              userName || "Líder R&D"
            )
          }
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#F05A28] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-[#d94d1e] cursor-pointer"
        >
          <MaterialIcon name="check_circle" size={14} />
          <span>Visto</span>
        </button>
      </div>
    </div>
  );
}
