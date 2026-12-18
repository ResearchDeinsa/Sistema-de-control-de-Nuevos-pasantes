"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import { AdminStateService } from "@/src/services/adminStateService";
import {
  isAllDepartmentsSector,
  isRelacionesCorporativasDepartment,
  type LicitacionItem,
  type LicitacionSourceFolder,
  type LicitacionSubfase,
  type WebmailSyncStatus,
} from "@/src/services/adminTypes";

interface LicitacionesWorkspaceProps {
  userEmail: string;
  userName: string;
  userRole: "pasante" | "lider" | "superadmin";
}

type FilterTab =
  | "todas"
  | "urgentes"
  | "sin_asignar"
  | "en_gestion"
  | "spam"
  | "cerradas";

type SubfaseFilter =
  | "todas"
  | "urgentes"
  | "sin_asignar"
  | "asignadas"
  | "completadas";

function isSubfaseClosingSoon(
  sf: LicitacionSubfase,
  nowMs: number
): boolean {
  if (sf.done) return false;
  if (!sf.closingAt || !sf.closingDateLabel) return false;
  if (/sin fecha|por confirmar/i.test(sf.closingDateLabel)) return false;
  // Cerca de llegar a su fin: dentro de las próximas 72 horas (incluye margen de cierre del día actual)
  return (
    sf.closingAt >= nowMs - 24 * 3600 * 1000 &&
    sf.closingAt <= nowMs + 72 * 3600 * 1000
  );
}

function formatDateTimeCR(ts?: number): string {
  if (!ts) return "—";
  try {
    return new Intl.DateTimeFormat("es-CR", {
      timeZone: "America/Costa_Rica",
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(ts));
  } catch {
    return new Date(ts).toLocaleString();
  }
}

export function LicitacionesWorkspace({
  userEmail,
  userName,
  userRole,
}: LicitacionesWorkspaceProps) {
  const canAssignOthers = userRole === "lider" || userRole === "superadmin";

  const [licitaciones, setLicitaciones] = useState<LicitacionItem[]>([]);
  const [webmailStatus, setWebmailStatus] = useState<WebmailSyncStatus | null>(
    null
  );
  const [collaborators, setCollaborators] = useState<
    { email: string; name: string; roleLabel: string }[]
  >([]);

  const [activeTab, setActiveTab] = useState<FilterTab>("todas");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [subfaseFilter, setSubfaseFilter] = useState<SubfaseFilter>("todas");
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [syncingWebmail, setSyncingWebmail] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<{
    type: "ok" | "error" | "info";
    text: string;
  } | null>(null);

  const [showPdfModal, setShowPdfModal] = useState(false);
  const [pdfFolder, setPdfFolder] =
    useState<LicitacionSourceFolder>("INBOX");
  const [pdfFromEmail, setPdfFromEmail] = useState("costarica@deinsaglobal.com");
  const [pdfSubject, setPdfSubject] = useState("Reporte de Licitaciones LATAM");
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Asignación seleccionada por cada subfase antes/al confirmar o directa
  const [newSubfaseCode, setNewSubfaseCode] = useState("");
  const [newSubfaseTitle, setNewSubfaseTitle] = useState("");
  const [newSubfaseBudget, setNewSubfaseBudget] = useState("");
  const [newSubfaseClosing, setNewSubfaseClosing] = useState("");
  const autoSyncRanRef = useRef(false);

  const runWebmailSync = useCallback(async (silent = false) => {
    if (!silent) {
      setSyncingWebmail(true);
      setSyncFeedback(null);
    }
    try {
      const res = await fetch("/api/webmail/sync", { method: "POST" });
      const data = await res.json();
      await AdminStateService.syncFromServer();

      if (!silent) {
        if (data.ok) {
          setSyncFeedback({
            type: "ok",
            text:
              data.importedCount > 0
                ? `Revisión Webmail completada: ${data.importedCount} nueva(s) fase(s) de correo detectada(s) (Entrada: ${data.inboxCount}, SPAM: ${data.spamCount}).`
                : `Webmail revisado sin alterar el buzón (Entrada: ${data.inboxCount}, SPAM: ${data.spamCount}). Sin correos nuevos.`,
          });
        } else {
          setSyncFeedback({
            type: "error",
            text:
              data.error ||
              "No fue posible consultar el correo en este momento.",
          });
        }
      }
    } catch {
      if (!silent) {
        setSyncFeedback({
          type: "error",
          text: "Error de red intentando consultar Webmail.",
        });
      }
    } finally {
      if (!silent) {
        setSyncingWebmail(false);
      }
    }
  }, []);

  useEffect(() => {
    const sync = () => {
      setLicitaciones(AdminStateService.getLicitaciones());
      setWebmailStatus(AdminStateService.getWebmailSyncStatus());

      const pasantes = AdminStateService.getPasantes().filter(
        (p) =>
          p.status === "activo" &&
          isRelacionesCorporativasDepartment(p.department)
      );
      const leaders = AdminStateService.getLeaders().filter(
        (l) =>
          l.status === "activo" &&
          (isRelacionesCorporativasDepartment(l.sector) ||
            isAllDepartmentsSector(l.sector))
      );

      const roster: { email: string; name: string; roleLabel: string }[] = [];
      for (const p of pasantes) {
        roster.push({ email: p.email, name: p.name, roleLabel: "Pasante RC" });
      }
      for (const l of leaders) {
        if (
          !roster.some((r) => r.email.toLowerCase() === l.email.toLowerCase())
        ) {
          roster.push({ email: l.email, name: l.name, roleLabel: "Líder RC" });
        }
      }
      setCollaborators(roster);
    };

    const init = window.setTimeout(() => {
      sync();
      void AdminStateService.ensureLicitacionesLoaded();
      if (!autoSyncRanRef.current) {
        autoSyncRanRef.current = true;
        void runWebmailSync(true);
      }
    }, 0);

    const unsub = AdminStateService.subscribeLiveState(sync, 1800);
    const clockTick = window.setInterval(() => setNowMs(Date.now()), 30000);
    const mailPoll = window.setInterval(() => {
      if (
        typeof document === "undefined" ||
        document.visibilityState === "visible"
      ) {
        void runWebmailSync(true);
      }
    }, 60000);

    return () => {
      window.clearTimeout(init);
      window.clearInterval(clockTick);
      window.clearInterval(mailPoll);
      unsub();
    };
  }, [runWebmailSync]);

  const selectedItem = useMemo(
    () => licitaciones.find((l) => l.id === selectedId) || null,
    [licitaciones, selectedId]
  );

  const kpis = useMemo(() => {
    let totalSubfases = 0;
    let unassignedSubfases = 0;
    let assignedSubfases = 0;
    let completedSubfases = 0;
    let urgentSubfases = 0;

    for (const fase of licitaciones) {
      for (const sf of fase.subfases || []) {
        totalSubfases += 1;
        if (sf.done) completedSubfases += 1;
        if (sf.assignedToEmail) assignedSubfases += 1;
        else unassignedSubfases += 1;
        if (isSubfaseClosingSoon(sf, nowMs)) urgentSubfases += 1;
      }
    }

    const spamFases = licitaciones.filter((l) => l.rescuedFromSpam).length;
    const urgentFases = licitaciones.filter((l) =>
      (l.subfases || []).some((sf) => isSubfaseClosingSoon(sf, nowMs))
    ).length;
    const pendingApprovalCount = licitaciones.filter(
      (l) => l.alertPendingApproval
    ).length;

    return {
      totalFases: licitaciones.length,
      totalSubfases,
      unassignedSubfases,
      assignedSubfases,
      completedSubfases,
      urgentSubfases,
      urgentFases,
      spamFases,
      pendingApprovalCount,
    };
  }, [licitaciones, nowMs]);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...licitaciones]
      .sort((a, b) => (b.receivedAt || 0) - (a.receivedAt || 0))
      .filter((item) => {
        if (
          activeTab === "urgentes" &&
          !(item.subfases || []).some((sf) => isSubfaseClosingSoon(sf, nowMs))
        ) {
          return false;
        }
        if (activeTab === "sin_asignar" && item.status !== "sin_asignar") {
          return false;
        }
        if (activeTab === "en_gestion" && item.status !== "en_gestion") {
          return false;
        }
        if (activeTab === "spam" && !item.rescuedFromSpam) {
          return false;
        }
        if (activeTab === "cerradas" && item.status !== "cerrada") {
          return false;
        }
        if (q) {
          const subText = (item.subfases || [])
            .map(
              (s) =>
                `${s.code} ${s.title} ${s.entity || ""} ${
                  s.budgetLabel || ""
                } ${s.category || ""} ${s.assignedToName || ""}`
            )
            .join(" ");
          const hay = `${item.code} ${item.title} ${item.entity} ${
            item.pdfFileName || ""
          } ${subText}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [licitaciones, activeTab, searchQuery, nowMs]);

  const filteredModalSubfases = useMemo(() => {
    if (!selectedItem) return [];
    const q = searchQuery.trim().toLowerCase();
    return (selectedItem.subfases || []).filter((sf) => {
      if (subfaseFilter === "urgentes" && !isSubfaseClosingSoon(sf, nowMs)) {
        return false;
      }
      if (subfaseFilter === "sin_asignar" && sf.assignedToEmail) return false;
      if (subfaseFilter === "asignadas" && !sf.assignedToEmail) return false;
      if (subfaseFilter === "completadas" && !sf.done) return false;
      if (q) {
        const hay = `${sf.code} ${sf.title} ${sf.entity || ""} ${
          sf.budgetLabel || ""
        } ${sf.category || ""} ${sf.priorityLabel || ""} ${
          sf.assignedToName || ""
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [selectedItem, subfaseFilter, searchQuery, nowMs]);

  async function handlePdfUpload(e: React.FormEvent) {
    e.preventDefault();
    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      setSyncFeedback({
        type: "error",
        text: "Selecciona un archivo PDF antes de subir.",
      });
      return;
    }

    setUploadingPdf(true);
    setSyncFeedback(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("sourceFolder", pdfFolder);
      formData.append("fromEmail", pdfFromEmail);
      formData.append("emailSubject", pdfSubject);

      const res = await fetch("/api/licitaciones/import-pdf", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      await AdminStateService.syncFromServer();

      if (res.ok && data.ok) {
        const importedFase = (data.imported || [])[0] as
          | LicitacionItem
          | undefined;
        const sfCount = importedFase?.subfases?.length || 0;
        setSyncFeedback({
          type: "ok",
          text: `PDF procesado: fase creada con ${sfCount} licitación(es) como subfases listas para repartir.`,
        });
        setShowPdfModal(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      } else {
        setSyncFeedback({
          type: "error",
          text: data.error || "No se pudo leer el archivo PDF.",
        });
      }
    } catch {
      setSyncFeedback({
        type: "error",
        text: "Error al subir el PDF al servidor.",
      });
    } finally {
      setUploadingPdf(false);
    }
  }

  function handleAssignSubfase(subfase: LicitacionSubfase, targetEmail: string) {
    if (!selectedItem) return;
    if (!targetEmail) {
      AdminStateService.assignLicitacionSubfase(
        selectedItem.id,
        subfase.id,
        "",
        "",
        userName || userEmail
      );
      return;
    }
    const col = collaborators.find(
      (c) => c.email.toLowerCase() === targetEmail.toLowerCase()
    );
    AdminStateService.assignLicitacionSubfase(
      selectedItem.id,
      subfase.id,
      col?.email || targetEmail,
      col?.name || targetEmail,
      userName || userEmail
    );
  }

  function handleAddManualSubfase(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedItem || !newSubfaseTitle.trim()) return;
    const nextOrder = (selectedItem.subfases?.length || 0) + 1;
    AdminStateService.addLicitacionSubfase(selectedItem.id, {
      id: `sf-${crypto.randomUUID().slice(0, 8)}`,
      order: nextOrder,
      code:
        newSubfaseCode.trim() ||
        `LIC-MANUAL-${String(nextOrder).padStart(2, "0")}`,
      title: newSubfaseTitle.trim(),
      budgetLabel: newSubfaseBudget.trim() || undefined,
      closingDateLabel: newSubfaseClosing.trim() || "Por confirmar",
      done: false,
    });
    setNewSubfaseCode("");
    setNewSubfaseTitle("");
    setNewSubfaseBudget("");
    setNewSubfaseClosing("");
  }

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
            INTELIGENCIA COMERCIAL · RELACIONES CORPORATIVAS · EN VIVO
          </p>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#121316]">
            Centro de Alertas y Licitaciones
          </h1>
          <p className="max-w-2xl text-xs sm:text-sm text-[#6C707A]">
            Cada correo recibido de Webmail (Entrada o SPAM) entra como una{" "}
            <strong>Fase</strong>, y todas las licitaciones de su PDF se cargan
            como <strong>Subfases</strong> con toda su información para revisar
            una por una y asignarlas al equipo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#EAE5DB] bg-white px-3.5 py-2 shadow-2xs">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${
              webmailStatus?.lastSuccessAt
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "bg-[#FAF7F2] text-[#4B5563] border border-[#EAE5DB]"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                webmailStatus?.lastSuccessAt ? "bg-emerald-500" : "bg-[#F05A28]"
              }`}
            />
            Webmail Corporativo:{" "}
            {webmailStatus?.lastSuccessAt ? "Conectado" : "Monitoreo activo"}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
            <MaterialIcon name="mark_email_read" size={14} />
            Filtro Correo + Spam: Activo
          </span>
        </div>
      </div>

      {syncFeedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-semibold ${
            syncFeedback.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : syncFeedback.type === "error"
              ? "border-red-200 bg-red-50 text-red-800"
              : "border-amber-200 bg-amber-50 text-amber-800"
          }`}
        >
          <span>{syncFeedback.text}</span>
          <button
            type="button"
            onClick={() => setSyncFeedback(null)}
            className="rounded-lg px-2 py-1 text-[11px] font-bold hover:bg-black/5 cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* 4 Tarjetas KPI */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-3xl bg-[#F05A28] p-5 text-white shadow-md shadow-[#F05A28]/20">
          <p className="text-xs font-bold text-white/90">
            Licitaciones sin asignar (Subfases)
          </p>
          <p className="mt-2 text-3xl font-black">{kpis.unassignedSubfases}</p>
          <p className="mt-1 text-[11px] font-semibold text-white/90">
            {kpis.pendingApprovalCount > 0
              ? `${kpis.pendingApprovalCount} correo(s) esperando Aprobado`
              : `De ${kpis.totalSubfases} subfase(s) detectadas en PDF`}
          </p>
        </div>

        <div className="rounded-3xl border border-[#EAE5DB] bg-white p-5 shadow-2xs">
          <p className="text-xs font-bold text-[#6C707A]">
            Subfases repartidas / en gestión
          </p>
          <p className="mt-2 text-3xl font-black text-[#121316]">
            {kpis.assignedSubfases}
          </p>
          <p className="mt-1 text-[11px] font-semibold text-emerald-600">
            {kpis.totalFases} fase(s) de correo registradas
          </p>
        </div>

        <div className="rounded-3xl border border-[#EAE5DB] bg-white p-5 shadow-2xs">
          <p className="text-xs font-bold text-[#6C707A]">
            Rescatadas de Spam
          </p>
          <p className="mt-2 text-3xl font-black text-[#121316]">
            {kpis.spamFases}
          </p>
          <p className="mt-1 text-[11px] font-semibold text-amber-600">
            Bandeja SPAM Webmail: {webmailStatus?.spamCount ?? 0} mensajes
          </p>
        </div>

        <div className="rounded-3xl border border-[#EAE5DB] bg-white p-5 shadow-2xs">
          <p className="text-xs font-bold text-[#6C707A]">
            Cierres próximos / Completadas
          </p>
          <p className="mt-2 text-3xl font-black text-[#121316]">
            <span className={kpis.urgentSubfases > 0 ? "text-red-600" : ""}>
              {kpis.urgentSubfases}
            </span>
            <span className="text-base font-bold text-[#6C707A]">
              {" "}
              · {kpis.completedSubfases}/{kpis.totalSubfases} listas
            </span>
          </p>
          <p
            className={`mt-1 text-[11px] font-semibold ${
              kpis.urgentSubfases > 0 ? "text-red-600" : "text-emerald-600"
            }`}
          >
            {kpis.urgentSubfases > 0
              ? `${kpis.urgentFases} fase(s) en rojo por fecha cercana`
              : "Sin licitaciones próximas a vencer"}
          </p>
        </div>
      </div>

      {/* Contenedor principal de Correos (Fases) */}
      <div className="rounded-3xl border border-[#EAE5DB] bg-white p-4 sm:p-6 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2] p-1">
            {(
              [
                {
                  id: "todas",
                  label: `Todas las fases (${licitaciones.length})`,
                },
                {
                  id: "urgentes",
                  label: `Cierres próximos (${kpis.urgentFases})`,
                },
                {
                  id: "sin_asignar",
                  label: `Sin iniciar (${
                    licitaciones.filter((l) => l.status === "sin_asignar")
                      .length
                  })`,
                },
                {
                  id: "en_gestion",
                  label: `En gestión (${
                    licitaciones.filter((l) => l.status === "en_gestion").length
                  })`,
                },
                {
                  id: "spam",
                  label: `Rescatadas de Spam (${kpis.spamFases})`,
                },
                {
                  id: "cerradas",
                  label: `Cerradas (${
                    licitaciones.filter((l) => l.status === "cerrada").length
                  })`,
                },
              ] as { id: FilterTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-[#121316] text-white shadow-2xs"
                    : "text-[#4B5563] hover:bg-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void runWebmailSync(false)}
              disabled={syncingWebmail}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#121316] px-4 py-2 text-xs font-bold text-white hover:bg-[#F05A28] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <MaterialIcon name="sync" size={15} />
              <span>
                {syncingWebmail ? "Revisando Webmail..." : "Sincronizar Webmail"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowPdfModal((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#F05A28]/40 bg-[#FFF5F1] px-3.5 py-2 text-xs font-bold text-[#F05A28] hover:bg-[#F05A28] hover:text-white transition-colors cursor-pointer"
            >
              <MaterialIcon name="picture_as_pdf" size={15} />
              <span>Subir PDF</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <MaterialIcon
              name="search"
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6C707A]"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar fase o subfase por expediente (CO1.REQ...), entidad, presupuesto, categoría o responsable..."
              className="w-full rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2] py-2 pl-9 pr-4 text-xs font-medium text-[#121316] outline-none focus:border-[#F05A28]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#6C707A]">
            <span>
              Última revisión:{" "}
              <strong className="text-[#121316]">
                {webmailStatus?.lastCheckedAt
                  ? formatDateTimeCR(webmailStatus.lastCheckedAt)
                  : "En curso"}
              </strong>
            </span>
            {webmailStatus?.inboxCount ? (
              <>
                <span>·</span>
                <span>
                  Entrada: <strong>{webmailStatus.inboxCount}</strong> · SPAM:{" "}
                  <strong>{webmailStatus.spamCount}</strong>
                </span>
              </>
            ) : null}
          </div>
        </div>

        {/* Formulario subir PDF manual */}
        {showPdfModal && (
          <form
            onSubmit={handlePdfUpload}
            className="rounded-2xl border border-[#F05A28]/30 bg-[#FFF9F6] p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#F05A28]">
                Importar PDF (crea la Fase del reporte y cada licitación como Subfase)
              </p>
              <button
                type="button"
                onClick={() => setShowPdfModal(false)}
                className="text-xs font-bold text-[#6C707A] hover:text-[#121316] cursor-pointer"
              >
                Cerrar
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <div>
                <label className="block text-[11px] font-bold text-[#4B5563]">
                  Archivo PDF *
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  required
                  className="mt-1 block w-full rounded-xl border border-[#EAE5DB] bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#4B5563]">
                  Bandeja de origen
                </label>
                <select
                  value={pdfFolder}
                  onChange={(e) =>
                    setPdfFolder(e.target.value as LicitacionSourceFolder)
                  }
                  className="mt-1 w-full rounded-xl border border-[#EAE5DB] bg-white px-3 py-2 text-xs font-semibold"
                >
                  <option value="INBOX">Entrada Webmail (INBOX)</option>
                  <option value="SPAM">Rescatada de SPAM</option>
                  <option value="PDF_MANUAL">Carga manual PDF</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#4B5563]">
                  Remitente
                </label>
                <input
                  type="text"
                  value={pdfFromEmail}
                  onChange={(e) => setPdfFromEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#EAE5DB] bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#4B5563]">
                  Asunto / Nombre de fase
                </label>
                <input
                  type="text"
                  value={pdfSubject}
                  onChange={(e) => setPdfSubject(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#EAE5DB] bg-white px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="submit"
                disabled={uploadingPdf}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F05A28] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#E04D1B] disabled:opacity-50 cursor-pointer"
              >
                <MaterialIcon name="upload_file" size={15} />
                <span>
                  {uploadingPdf
                    ? "Analizando PDF..."
                    : "Procesar PDF y crear subfases"}
                </span>
              </button>
            </div>
          </form>
        )}

        {/* Listado de Correos / Fases */}
        {filteredList.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#EAE5DB] bg-[#FAF7F2] p-10 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF5F1] text-[#F05A28]">
              <MaterialIcon name="notifications_none" size={24} />
            </div>
            <p className="text-sm font-extrabold text-[#121316]">
              No hay correos / fases en esta vista todavía
            </p>
            <p className="mx-auto max-w-md text-xs text-[#6C707A]">
              La plataforma revisa Webmail corporativo (Entrada y SPAM) en modo
              solo lectura. Presiona <strong>Sincronizar Webmail</strong> o{" "}
              <strong>Subir PDF</strong> para cargar el reporte y ver todas sus
              licitaciones como subfases.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredList.map((fase, idx) => {
              const subfases = fase.subfases || [];
              const assignedCount = subfases.filter(
                (s) => Boolean(s.assignedToEmail)
              ).length;
              const doneCount = subfases.filter((s) => s.done).length;
              const urgentSubCount = subfases.filter((s) =>
                isSubfaseClosingSoon(s, nowMs)
              ).length;
              const isFaseUrgent = urgentSubCount > 0;
              const hasUnassigned = assignedCount < subfases.length;

              return (
                <div
                  key={fase.id}
                  className={`flex flex-col gap-4 rounded-2xl border p-4 sm:p-5 transition-all lg:flex-row lg:items-center lg:justify-between ${
                    isFaseUrgent
                      ? "border-red-500 bg-red-50/80 shadow-sm shadow-red-500/10"
                      : hasUnassigned
                      ? "border-[#F05A28]/45 bg-[#FFF9F6]"
                      : "border-[#EAE5DB] bg-white"
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white ${
                          isFaseUrgent ? "bg-red-600" : "bg-[#121316]"
                        }`}
                      >
                        FASE {filteredList.length - idx} · {fase.code}
                      </span>

                      {isFaseUrgent && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-white">
                          <MaterialIcon name="warning" size={12} />
                          Cierre próximo ({urgentSubCount})
                        </span>
                      )}

                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          fase.rescuedFromSpam
                            ? "bg-amber-100 text-amber-800"
                            : "bg-[#FAF7F2] border border-[#EAE5DB] text-[#4B5563]"
                        }`}
                      >
                        {fase.portalOrSource}
                      </span>

                      {fase.pdfFileName && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-[10px] font-bold text-red-700">
                          <MaterialIcon name="picture_as_pdf" size={12} />
                          {fase.pdfFileName}
                        </span>
                      )}

                      {fase.alertPendingApproval && (
                        <span className="rounded-full bg-[#F05A28] px-2.5 py-0.5 text-[10px] font-bold text-white">
                          Esperando Aprobado
                        </span>
                      )}
                    </div>

                    <h3
                      className={`text-sm sm:text-base font-extrabold ${
                        isFaseUrgent ? "text-red-900" : "text-[#121316]"
                      }`}
                    >
                      {fase.title}
                    </h3>

                    <p className="text-xs text-[#6C707A]">
                      Remitente: <strong className="text-[#121316]">{fase.entity}</strong>
                      {fase.searchDateLabel
                        ? ` · Búsqueda: ${fase.searchDateLabel}`
                        : ""}
                      {" · "}Recibido: {formatDateTimeCR(fase.receivedAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-5 lg:shrink-0">
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#6C707A]">
                        Subfases (Licitaciones)
                      </p>
                      <p className="mt-0.5 text-xs font-extrabold text-[#121316]">
                        {assignedCount}/{subfases.length} asignadas ·{" "}
                        {doneCount}/{subfases.length} listas
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {fase.alertPendingApproval && (
                        <button
                          type="button"
                          onClick={() =>
                            AdminStateService.approveLicitacionAlert(
                              fase.id,
                              userName || userEmail,
                              userEmail
                            )
                          }
                          className="rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-600 hover:text-white transition-colors cursor-pointer"
                        >
                          Aprobado
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(fase.id);
                          setSubfaseFilter("todas");
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold text-white shadow-sm transition-colors cursor-pointer ${
                          isFaseUrgent
                            ? "bg-red-600 hover:bg-red-700"
                            : "bg-[#F05A28] hover:bg-[#E04D1B]"
                        }`}
                      >
                        <MaterialIcon name="view_list" size={16} />
                        <span>
                          Ver subfases ({subfases.length} licitaciones)
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2] px-4 py-3 text-[11px] font-medium text-[#6C707A]">
          <strong>Flujo automático (Solo lectura):</strong> 1. Cada correo nuevo
          (Entrada o SPAM) entra como una <strong>Fase</strong> y mantiene la
          notificación fija hasta presionar <strong>Aprobado</strong> → 2. Al
          abrir la fase ves todas las licitaciones del PDF como{" "}
          <strong>Subfases</strong> con su expediente, presupuesto, fecha de
          cierre, resumen y enlace → 3. Se asigna un responsable específico a
          cada subfase.
        </div>
      </div>

      {/* Modal de Fase: Todas las Subfases (Licitaciones del PDF) una por una */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-5 backdrop-blur-xs">
          <div className="max-h-[94vh] w-full max-w-5xl overflow-y-auto rounded-3xl border border-[#EAE5DB] bg-[#FAF7F2] p-5 sm:p-7 shadow-2xl space-y-5">
            {/* Cabecera de la Fase (Correo / PDF) */}
            <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[#EAE5DB] bg-white p-4 sm:p-5">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#121316] px-3 py-0.5 text-[11px] font-black text-white">
                    {selectedItem.code}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      selectedItem.rescuedFromSpam
                        ? "bg-amber-100 text-amber-800"
                        : "bg-[#FAF7F2] text-[#4B5563]"
                    }`}
                  >
                    {selectedItem.portalOrSource}
                  </span>
                  {selectedItem.pdfDataUrl && (
                    <a
                      href={selectedItem.pdfDataUrl}
                      download={selectedItem.pdfFileName || "licitaciones.pdf"}
                      className="inline-flex items-center gap-1 rounded-full bg-[#121316] px-3 py-0.5 text-[11px] font-bold text-white hover:bg-[#F05A28]"
                    >
                      <MaterialIcon name="download" size={12} />
                      <span>Descargar PDF ({selectedItem.pdfFileName})</span>
                    </a>
                  )}
                  {selectedItem.alertPendingApproval && (
                    <button
                      type="button"
                      onClick={() =>
                        AdminStateService.approveLicitacionAlert(
                          selectedItem.id,
                          userName || userEmail,
                          userEmail
                        )
                      }
                      className="rounded-full bg-[#F05A28] px-3 py-0.5 text-[11px] font-bold text-white hover:bg-[#E04D1B] cursor-pointer"
                    >
                      Presionar Aprobado
                    </button>
                  )}
                </div>

                <h2 className="text-lg sm:text-xl font-black text-[#121316]">
                  {selectedItem.title}
                </h2>
                <p className="text-xs text-[#6C707A]">
                  Remitente: <strong className="text-[#121316]">{selectedItem.entity}</strong>
                  {" · "}Recibido: {formatDateTimeCR(selectedItem.receivedAt)}
                  {selectedItem.alertApprovedByName
                    ? ` · Notificación aprobada por ${selectedItem.alertApprovedByName}`
                    : ""}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] text-[#121316] hover:bg-[#EFE9DF] cursor-pointer"
                aria-label="Cerrar fase"
              >
                <MaterialIcon name="close" size={18} />
              </button>
            </div>

            {/* Filtros de Subfases */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex flex-wrap items-center gap-1 rounded-2xl border border-[#EAE5DB] bg-white p-1">
                {(
                  [
                    {
                      id: "todas",
                      label: `Todas las subfases (${
                        (selectedItem.subfases || []).length
                      })`,
                    },
                    {
                      id: "urgentes",
                      label: `Cierres próximos (${
                        (selectedItem.subfases || []).filter((s) =>
                          isSubfaseClosingSoon(s, nowMs)
                        ).length
                      })`,
                    },
                    {
                      id: "sin_asignar",
                      label: `Sin asignar (${
                        (selectedItem.subfases || []).filter(
                          (s) => !s.assignedToEmail
                        ).length
                      })`,
                    },
                    {
                      id: "asignadas",
                      label: `Asignadas (${
                        (selectedItem.subfases || []).filter((s) =>
                          Boolean(s.assignedToEmail)
                        ).length
                      })`,
                    },
                    {
                      id: "completadas",
                      label: `Completadas (${
                        (selectedItem.subfases || []).filter((s) => s.done)
                          .length
                      })`,
                    },
                  ] as { id: SubfaseFilter; label: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSubfaseFilter(t.id)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                      subfaseFilter === t.id
                        ? "bg-[#121316] text-white"
                        : "text-[#4B5563] hover:bg-[#FAF7F2]"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {canAssignOthers && (
                <button
                  type="button"
                  onClick={() => {
                    AdminStateService.deleteLicitacion(selectedItem.id);
                    setSelectedId(null);
                  }}
                  className="text-xs font-bold text-red-600 hover:underline cursor-pointer"
                >
                  Eliminar fase completa
                </button>
              )}
            </div>

            {/* Lista de Subfases (1 tarjeta completa por cada licitación del PDF) */}
            <div className="space-y-3">
              {filteredModalSubfases.map((sf) => {
                const isUnassigned = !sf.assignedToEmail;
                const isUrgent = isSubfaseClosingSoon(sf, nowMs);
                return (
                  <div
                    key={sf.id}
                    className={`rounded-2xl border p-4 sm:p-5 space-y-3 transition-all ${
                      sf.done
                        ? "border-emerald-200 bg-emerald-50/40"
                        : isUrgent
                        ? "border-red-500 bg-red-50 ring-1 ring-red-400/50"
                        : isUnassigned
                        ? "border-[#F05A28]/45 bg-white"
                        : "border-[#EAE5DB] bg-white"
                    }`}
                  >
                    {/* Fila superior: Orden, Prioridad, Expediente, Categoría y Estado checkbox */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[10px] font-black text-white ${
                            isUrgent ? "bg-red-600" : "bg-[#121316]"
                          }`}
                        >
                          Subfase #{sf.order}
                        </span>
                        {isUrgent && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 text-[10px] font-black uppercase text-white">
                            <MaterialIcon name="warning" size={12} />
                            Cierre próximo · {sf.closingDateLabel}
                          </span>
                        )}
                        {sf.priorityLabel && (
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                              /ALTA/i.test(sf.priorityLabel)
                                ? "bg-[#F05A28] text-white"
                                : "bg-[#EFE9DF] text-[#121316]"
                            }`}
                          >
                            {sf.priorityLabel}
                          </span>
                        )}
                        <span
                          className={`text-xs font-black ${
                            isUrgent ? "text-red-700" : "text-[#F05A28]"
                          }`}
                        >
                          Expediente: {sf.code}
                        </span>
                        {sf.category && (
                          <span className="rounded-full border border-[#EAE5DB] bg-[#FAF7F2] px-2.5 py-0.5 text-[10px] font-bold text-[#121316]">
                            {sf.category}
                          </span>
                        )}
                      </div>

                      <label className="inline-flex items-center gap-2 rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-1.5 text-xs font-bold text-[#121316] cursor-pointer hover:border-[#F05A28]">
                        <input
                          type="checkbox"
                          checked={sf.done}
                          onChange={() =>
                            AdminStateService.toggleLicitacionSubfase(
                              selectedItem.id,
                              sf.id,
                              userName || userEmail
                            )
                          }
                          className="h-4 w-4 accent-[#F05A28]"
                        />
                        <span>{sf.done ? "Completada" : "Marcar lista"}</span>
                      </label>
                    </div>

                    {/* Título / Objeto completo de la licitación */}
                    <h3
                      className={`text-sm sm:text-base font-extrabold leading-snug ${
                        sf.done
                          ? "line-through text-[#6C707A]"
                          : isUrgent
                          ? "text-red-900"
                          : "text-[#121316]"
                      }`}
                    >
                      {sf.title}
                    </h3>

                    {/* Toda la información de entidad, precio, fecha de cierre, resumen y enlace */}
                    <div
                      className={`grid grid-cols-1 gap-2 rounded-xl border p-3 text-xs md:grid-cols-3 ${
                        isUrgent
                          ? "border-red-200 bg-white/90"
                          : "border-[#EAE5DB] bg-[#FAF7F2]"
                      }`}
                    >
                      <div>
                        <p className="text-[10px] font-extrabold uppercase text-[#6C707A]">
                          Entidad / Ubicación / Portal
                        </p>
                        <p className="mt-0.5 font-bold text-[#121316]">
                          {sf.entity || "Por confirmar"}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-extrabold uppercase text-[#6C707A]">
                          Precio / Presupuesto
                        </p>
                        <p className="mt-0.5 font-extrabold text-emerald-700">
                          {sf.budgetLabel || "No especificado"}
                        </p>
                      </div>
                      <div
                        className={
                          isUrgent
                            ? "rounded-lg bg-red-100/80 px-2.5 py-1"
                            : ""
                        }
                      >
                        <p
                          className={`text-[10px] font-extrabold uppercase ${
                            isUrgent ? "text-red-700" : "text-[#6C707A]"
                          }`}
                        >
                          Fecha de cierre / entrega
                        </p>
                        <p
                          className={`mt-0.5 font-extrabold ${
                            isUrgent ? "text-red-800" : "text-[#121316]"
                          }`}
                        >
                          {sf.closingDateLabel || "Sin fecha de cierre"}
                        </p>
                      </div>
                    </div>

                    {sf.aiHighlight && (
                      <p className="rounded-xl border border-[#EAE5DB] bg-[#FAF7F2]/60 px-3 py-2 text-xs text-[#4B5563]">
                        <strong className="text-[#121316]">Resumen:</strong>{" "}
                        {sf.aiHighlight}
                      </p>
                    )}

                    {/* Pie de subfase: Enlace al portal + Asignar persona a ESTA subfase */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[#EAE5DB]">
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        {sf.portalUrl && (
                          <a
                            href={sf.portalUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-xl border border-[#F05A28]/40 bg-[#FFF5F1] px-3 py-1.5 text-[11px] font-bold text-[#F05A28] hover:bg-[#F05A28] hover:text-white transition-colors"
                          >
                            <MaterialIcon name="open_in_new" size={14} />
                            <span>Abrir en portal</span>
                          </a>
                        )}
                        {sf.done && sf.completedBy && (
                          <span className="text-[11px] font-semibold text-emerald-700">
                            Completada por {sf.completedBy} ·{" "}
                            {formatDateTimeCR(sf.completedAt)}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {sf.assignedToName ? (
                          <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
                            Asignado a: {sf.assignedToName}
                            {sf.assignedAt
                              ? ` · ${formatDateTimeCR(sf.assignedAt)}`
                              : ""}
                          </span>
                        ) : (
                          <span className="rounded-full border border-[#F05A28]/50 bg-[#FFF5F1] px-3 py-1 text-[11px] font-bold text-[#F05A28]">
                            Sin asignar
                          </span>
                        )}

                        {canAssignOthers ? (
                          <select
                            value={sf.assignedToEmail || ""}
                            onChange={(e) =>
                              handleAssignSubfase(sf, e.target.value)
                            }
                            aria-label={`Asignar licitación ${sf.code}`}
                            className="rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-1.5 text-xs font-bold text-[#121316] outline-none focus:border-[#F05A28]"
                          >
                            <option value="">Sin asignar (Disponible)</option>
                            {collaborators.map((c) => (
                              <option key={c.email} value={c.email}>
                                Asignar a: {c.name} ({c.roleLabel})
                              </option>
                            ))}
                          </select>
                        ) : (
                          isUnassigned && (
                            <button
                              type="button"
                              onClick={() =>
                                AdminStateService.claimLicitacionSubfase(
                                  selectedItem.id,
                                  sf.id,
                                  userEmail,
                                  userName || userEmail
                                )
                              }
                              className="rounded-xl bg-[#F05A28] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#E04D1B] cursor-pointer"
                            >
                              Tomar esta licitación
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Agregar una subfase manual a esta fase si hace falta */}
            <form
              onSubmit={handleAddManualSubfase}
              className="rounded-2xl border border-dashed border-[#EAE5DB] bg-white p-4 space-y-3"
            >
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6C707A]">
                + Agregar otra licitación (subfase) a esta fase
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                <input
                  type="text"
                  value={newSubfaseCode}
                  onChange={(e) => setNewSubfaseCode(e.target.value)}
                  placeholder="Expediente (ej. CO1.REQ...)"
                  className="rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={newSubfaseTitle}
                  onChange={(e) => setNewSubfaseTitle(e.target.value)}
                  placeholder="Título / Objeto de la licitación *"
                  required
                  className="rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-1.5 text-xs sm:col-span-2"
                />
                <input
                  type="text"
                  value={newSubfaseBudget}
                  onChange={(e) => setNewSubfaseBudget(e.target.value)}
                  placeholder="Precio / Presupuesto"
                  className="rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-1.5 text-xs"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  type="text"
                  value={newSubfaseClosing}
                  onChange={(e) => setNewSubfaseClosing(e.target.value)}
                  placeholder="Fecha de cierre / entrega (opcional)"
                  className="flex-1 min-w-[200px] rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#121316] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#F05A28] cursor-pointer"
                >
                  + Agregar subfase
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
