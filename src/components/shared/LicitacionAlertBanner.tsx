"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import { AdminStateService } from "@/src/services/adminStateService";
import type { LicitacionItem } from "@/src/services/adminTypes";

interface LicitacionAlertBannerProps {
  userEmail: string;
  userName: string;
  targetHref: string;
  hideLinkButton?: boolean;
  onSelectLicitacion?: (item: LicitacionItem) => void;
}

function formatRelativeArrival(ts: number): string {
  const diffSec = Math.max(1, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return `HACE ${diffSec} SEG`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `HACE ${diffMin} MIN`;
  const diffHours = Math.floor(diffMin / 60);
  return `HACE ${diffHours} H`;
}

export function LicitacionAlertBanner({
  userEmail,
  userName,
  targetHref,
  hideLinkButton = false,
  onSelectLicitacion,
}: LicitacionAlertBannerProps) {
  const [pendingAlerts, setPendingAlerts] = useState<LicitacionItem[]>([]);
  const [, setTick] = useState(0);

  useEffect(() => {
    const sync = () => {
      const list = AdminStateService.getLicitaciones().filter(
        (l) => l.alertPendingApproval
      );
      setPendingAlerts(list);
    };
    const runWebmailCheckIfStale = () => {
      const lastChecked =
        AdminStateService.getWebmailSyncStatus()?.lastCheckedAt || 0;
      if (Date.now() - lastChecked < 120000) return;
      void fetch("/api/webmail/sync", { method: "POST" })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data && data.importedCount > 0) {
            return AdminStateService.syncFromServer();
          }
          return null;
        })
        .catch(() => {});
    };
    const init = window.setTimeout(() => {
      sync();
      void AdminStateService.ensureLicitacionesLoaded();
      runWebmailCheckIfStale();
    }, 800);
    const unsub = AdminStateService.subscribeLiveState(sync, 2500);
    const timer = window.setInterval(() => setTick((t) => t + 1), 10000);
    const mailPoll = window.setInterval(() => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        runWebmailCheckIfStale();
      }
    }, 180000);
    return () => {
      window.clearTimeout(init);
      window.clearInterval(timer);
      window.clearInterval(mailPoll);
      unsub();
    };
  }, []);

  if (pendingAlerts.length === 0) return null;

  const current = pendingAlerts[0];
  const extraCount = pendingAlerts.length - 1;

  function handleApprove() {
    AdminStateService.approveLicitacionAlert(
      current.id,
      userName || userEmail,
      userEmail
    );
  }

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#131418] px-5 py-3.5 text-white shadow-lg"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3.5">
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#F05A28] px-3 py-1 text-[10px] font-black uppercase tracking-wider text-white shadow-sm">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
          NUEVA LICITACIÓN · {formatRelativeArrival(current.receivedAt)}
        </span>

        <div className="min-w-0">
          <p className="truncate text-xs sm:text-sm font-extrabold text-white">
            Llegó nueva licitación · {current.emailSubject || current.title}
            {extraCount > 0 ? ` (+${extraCount} correos más)` : ""}
          </p>
          <p className="truncate text-[11px] text-neutral-300">
            {(current.subfases || []).length} subfase(s) / licitaciones en PDF ·{" "}
            {current.portalOrSource}. Esta notificación permanecerá fija hasta
            presionar <strong className="text-white">Aprobado</strong>.
          </p>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {onSelectLicitacion ? (
          <button
            type="button"
            onClick={() => onSelectLicitacion(current)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            <MaterialIcon name="visibility" size={15} />
            <span>Ver fases</span>
          </button>
        ) : !hideLinkButton ? (
          <Link
            href={targetHref}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20 transition-colors"
          >
            <MaterialIcon name="notifications_active" size={15} />
            <span>Ir a Notificación</span>
          </Link>
        ) : null}

        <button
          type="button"
          onClick={handleApprove}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#F05A28] px-4 py-2 text-xs font-black text-white shadow-md shadow-[#F05A28]/25 hover:bg-[#E04D1B] transition-colors cursor-pointer"
        >
          <MaterialIcon name="check_circle" size={16} />
          <span>Aprobado</span>
        </button>
      </div>
    </div>
  );
}
