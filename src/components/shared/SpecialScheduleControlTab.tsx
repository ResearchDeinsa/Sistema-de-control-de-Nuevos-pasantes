"use client";

import React, { useMemo, useState } from "react";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import { getCostaRicaNow } from "@/src/lib/time/costaRicaTime";
import { AdminStateService } from "@/src/services/adminStateService";
import type {
  AttendanceShift,
  SpecialScheduleGrant,
  SpecialScheduleGrantKind,
} from "@/src/services/adminTypes";

export interface SpecialScheduleCollaborator {
  email: string;
  name: string;
  role: "pasante" | "lider";
  department: string;
}

interface SpecialScheduleControlTabProps {
  userEmail: string;
  userName: string;
  collaborators: SpecialScheduleCollaborator[];
  grants: SpecialScheduleGrant[];
  canConfigure: boolean;
}

const MONTH_NAMES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

const PERMISO_DURATIONS = [
  "1 hora",
  "2 horas",
  "Media jornada (Mañana)",
  "Media jornada (Tarde)",
  "Todo el día",
  "Rango de fechas",
];

function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(d.getDate()).padStart(2, "0")}`;
}

function getMonthCells(year: number, month: number) {
  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevDays = new Date(year, month, 0).getDate();

  const cells: { dateStr: string; dayNum: number; inMonth: boolean }[] = [];
  for (let i = startOffset - 1; i >= 0; i--) {
    const dayNum = prevDays - i;
    cells.push({
      dateStr: toDateStr(new Date(year, month - 1, dayNum)),
      dayNum,
      inMonth: false,
    });
  }
  for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
    cells.push({
      dateStr: toDateStr(new Date(year, month, dayNum)),
      dayNum,
      inMonth: true,
    });
  }
  const rem = (7 - (cells.length % 7)) % 7;
  for (let dayNum = 1; dayNum <= rem; dayNum++) {
    cells.push({
      dateStr: toDateStr(new Date(year, month + 1, dayNum)),
      dayNum,
      inMonth: false,
    });
  }
  return cells;
}

export function formatShiftLabel(shift: AttendanceShift | "both"): string {
  if (shift === "morning") return "Mañana";
  if (shift === "afternoon") return "Tarde";
  return "Mañana y Tarde";
}

export function SpecialScheduleControlTab({
  userEmail,
  userName,
  collaborators,
  grants,
  canConfigure,
}: SpecialScheduleControlTabProps) {
  const crInitial = useMemo(() => getCostaRicaNow(), []);
  const [kind, setKind] =
    useState<SpecialScheduleGrantKind>("horario_especial");
  const [targetEmail, setTargetEmail] = useState<string>(
    collaborators[0]?.email || "all"
  );
  const [shift, setShift] = useState<AttendanceShift | "both">("afternoon");
  const [durationLabel, setDurationLabel] = useState<string>("2 horas");
  const [startDate, setStartDate] = useState<string>(crInitial.dateStr);
  const [endDate, setEndDate] = useState<string>(crInitial.dateStr);
  const [pickingStep, setPickingStep] = useState<"start" | "end">("start");
  const [justification, setJustification] = useState<string>("");
  const [assignedByNameInput, setAssignedByNameInput] = useState<string>("");
  const [notice, setNotice] = useState<string | null>(null);
  const [listFilter, setListFilter] = useState<
    "todos" | "horario_especial" | "permiso"
  >("todos");

  const [viewMonth, setViewMonth] = useState(() => ({
    year: crInitial.year,
    month: crInitial.month,
  }));
  const [selectedCalDate, setSelectedCalDate] = useState<string>(
    crInitial.dateStr
  );

  const effectiveAssignedBy =
    assignedByNameInput.trim() || userName || "Líder Capital Humano";

  const monthCells = useMemo(
    () => getMonthCells(viewMonth.year, viewMonth.month),
    [viewMonth.month, viewMonth.year]
  );

  const effectiveTarget = useMemo(() => {
    if (targetEmail === "all") {
      return {
        email: "all",
        name: "Todos los colaboradores",
        department: "Todos",
      };
    }
    const found = collaborators.find(
      (c) => c.email.toLowerCase() === targetEmail.toLowerCase()
    );
    if (found) return found;
    return (
      collaborators[0] || {
        email: "all",
        name: "Todos los colaboradores",
        department: "Todos",
      }
    );
  }, [collaborators, targetEmail]);

  function handleCalendarDayClick(dateStr: string) {
    setSelectedCalDate(dateStr);
    if (!canConfigure) return;
    if (pickingStep === "start") {
      setStartDate(dateStr);
      if (dateStr > endDate) {
        setEndDate(dateStr);
      }
      setPickingStep("end");
    } else {
      if (dateStr < startDate) {
        setEndDate(startDate);
        setStartDate(dateStr);
      } else {
        setEndDate(dateStr);
      }
      setPickingStep("start");
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canConfigure) return;
    if (!justification.trim()) return;

    const cleanStart = startDate <= endDate ? startDate : endDate;
    const cleanEnd = startDate <= endDate ? endDate : startDate;

    AdminStateService.upsertSpecialSchedule({
      kind,
      targetEmail: effectiveTarget.email,
      targetName: effectiveTarget.name,
      targetDepartment: effectiveTarget.department || "Todos",
      shift,
      durationLabel:
        kind === "permiso"
          ? durationLabel.trim() || "Permiso autorizado"
          : formatShiftLabel(shift),
      startDate: cleanStart,
      endDate: cleanEnd,
      justification: justification.trim(),
      assignedByName: effectiveAssignedBy,
      assignedByEmail: userEmail,
      active: true,
    });

    setJustification("");
    setPickingStep("start");
    setNotice(
      kind === "permiso"
        ? `Permiso asignado por ${effectiveAssignedBy} a ${effectiveTarget.name} (${cleanStart} al ${cleanEnd}). Ya aparece en su asistencia y calendario.`
        : `Horario especial (${formatShiftLabel(shift)}) activado por ${effectiveAssignedBy} para ${effectiveTarget.name} (${cleanStart} al ${cleanEnd}).`
    );
    window.setTimeout(() => setNotice(null), 4500);
  }

  const filteredGrants = useMemo(() => {
    return grants.filter((g) => {
      if (listFilter !== "todos" && g.kind !== listFilter) return false;
      return true;
    });
  }, [grants, listFilter]);

  const grantsOnSelectedDay = useMemo(() => {
    return grants.filter(
      (g) =>
        g.active &&
        g.startDate <= selectedCalDate &&
        selectedCalDate <= g.endDate
    );
  }, [grants, selectedCalDate]);

  return (
    <div className="space-y-6">
      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-5 right-5 z-50 flex max-w-md items-center gap-3 rounded-2xl border border-emerald-500/40 bg-[#131418]/95 px-4 py-3 text-xs font-bold text-white shadow-2xl backdrop-blur-md"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
            <MaterialIcon name="check_circle" size={18} filled />
          </span>
          <span className="flex-1 leading-snug">{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Cerrar notificación"
            className="rounded-lg p-1 text-neutral-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <MaterialIcon name="close" size={14} />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Formulario de asignación */}
        {canConfigure && (
          <form
            onSubmit={handleSubmit}
            className="xl:col-span-5 rounded-3xl border border-[#EAE5DB] bg-white p-6 shadow-sm space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1ECE2] pb-4">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#F05A28]">
                  CONTROL CAPITAL HUMANO
                </p>
                <h2 className="mt-0.5 text-lg font-extrabold text-[#121316]">
                  Asignar Horario Especial o Permiso
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-1 text-[11px] font-bold text-[#121316]">
                <MaterialIcon name="person" size={13} className="text-[#F05A28]" />
                {effectiveAssignedBy}
              </span>
            </div>

            {/* Selector tipo: Horario especial vs Permiso */}
            <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2] p-1.5">
              <button
                type="button"
                onClick={() => setKind("horario_especial")}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition-all cursor-pointer ${
                  kind === "horario_especial"
                    ? "bg-violet-600 text-white shadow-sm"
                    : "text-neutral-600 hover:text-[#121316]"
                }`}
              >
                <MaterialIcon name="schedule" size={15} />
                <span>Horario especial</span>
              </button>
              <button
                type="button"
                onClick={() => setKind("permiso")}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition-all cursor-pointer ${
                  kind === "permiso"
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-neutral-600 hover:text-[#121316]"
                }`}
              >
                <MaterialIcon name="verified_user" size={15} />
                <span>Permiso</span>
              </button>
            </div>

            {/* Selector de persona */}
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-neutral-600 mb-1.5">
                Seleccionar pasante o colaborador *
              </label>
              <select
                value={effectiveTarget.email}
                onChange={(e) => setTargetEmail(e.target.value)}
                className="w-full rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] px-3.5 py-2.5 text-xs font-bold text-[#121316] outline-none focus:border-[#F05A28] cursor-pointer"
              >
                <option value="all">Todos los colaboradores (General)</option>
                {collaborators.map((c) => (
                  <option key={c.email} value={c.email}>
                    {c.name} · {c.department} ({c.email})
                  </option>
                ))}
              </select>
            </div>

            {/* Jornada o duración según tipo */}
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-neutral-600 mb-1.5">
                {kind === "permiso"
                  ? "Jornada y tiempo del permiso"
                  : "Jornada de horario especial"}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "morning", label: "Mañana" },
                    { id: "afternoon", label: "Tarde" },
                    { id: "both", label: "Ambas" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setShift(opt.id)}
                    className={`rounded-xl border py-2 text-xs font-bold transition-all cursor-pointer ${
                      shift === opt.id
                        ? kind === "permiso"
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : "border-violet-600 bg-violet-600 text-white"
                        : "border-[#E5DFD5] bg-[#FAF7F2] text-neutral-700 hover:border-[#121316]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {kind === "permiso" && (
                <div className="mt-3 space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {PERMISO_DURATIONS.map((dur) => (
                      <button
                        key={dur}
                        type="button"
                        onClick={() => setDurationLabel(dur)}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                          durationLabel === dur
                            ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                            : "border-[#E5DFD5] bg-white text-neutral-600 hover:border-emerald-400"
                        }`}
                      >
                        {dur}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    placeholder="Duración personalizada (ej. De 2:00 pm a 4:00 pm)"
                    value={durationLabel}
                    onChange={(e) => setDurationLabel(e.target.value)}
                    className="w-full rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] px-3 py-2 text-xs font-semibold text-[#121316] outline-none focus:border-emerald-600"
                  />
                </div>
              )}
            </div>

            {/* Fechas: de qué fecha a qué fecha */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-600">
                  Vigencia en calendario (Desde / Hasta) *
                </label>
                <span className="text-[10px] font-bold text-[#F05A28]">
                  Clic en el calendario: {pickingStep === "start" ? "Elige inicio" : "Elige fin"}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="block text-[10px] font-bold text-neutral-500 mb-1">
                    Fecha inicio
                  </span>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => {
                      const v = e.target.value;
                      setStartDate(v);
                      if (v > endDate) setEndDate(v);
                    }}
                    className="w-full rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] px-3 py-2 text-xs font-bold text-[#121316] outline-none focus:border-[#F05A28]"
                  />
                </div>
                <div>
                  <span className="block text-[10px] font-bold text-neutral-500 mb-1">
                    Fecha fin
                  </span>
                  <input
                    type="date"
                    required
                    min={startDate}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] px-3 py-2 text-xs font-bold text-[#121316] outline-none focus:border-[#F05A28]"
                  />
                </div>
              </div>
            </div>

            {/* Justificación */}
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-neutral-600 mb-1.5">
                Justificación *
              </label>
              <textarea
                rows={3}
                required
                placeholder={
                  kind === "permiso"
                    ? "Ej: Permiso autorizado por cita médica / trámite universitario..."
                    : "Ej: Horario universitario en la jornada de la tarde..."
                }
                value={justification}
                onChange={(e) => setJustification(e.target.value)}
                className="w-full rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] p-3 text-xs text-[#121316] outline-none focus:border-[#F05A28] resize-none"
              />
            </div>

            {/* Quién asignó el permiso / horario */}
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-neutral-600 mb-1.5">
                Asignado por (tu nombre visible para el equipo)
              </label>
              <input
                type="text"
                placeholder={userName || "Nombre del líder de Capital Humano"}
                value={assignedByNameInput}
                onChange={(e) => setAssignedByNameInput(e.target.value)}
                className="w-full rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] px-3 py-2 text-xs font-bold text-[#121316] outline-none focus:border-[#F05A28]"
              />
              <p className="mt-1 text-[10px] text-neutral-500">
                Se mostrará automáticamente como{" "}
                <strong className="text-[#121316]">{effectiveAssignedBy}</strong>{" "}
                en la asistencia y agenda de la persona.
              </p>
            </div>

            <button
              type="submit"
              className={`w-full inline-flex items-center justify-center gap-2 rounded-2xl py-3 text-xs font-extrabold text-white shadow-md transition-colors cursor-pointer ${
                kind === "permiso"
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-violet-600 hover:bg-violet-700"
              }`}
            >
              <MaterialIcon name="check_circle" size={16} />
              <span>
                {kind === "permiso"
                  ? "Otorgar permiso en tiempo real"
                  : "Activar horario especial en tiempo real"}
              </span>
            </button>
          </form>
        )}

        {/* Calendario de vigencia + Detalle del día */}
        <div
          className={`${
            canConfigure ? "xl:col-span-7" : "xl:col-span-12"
          } space-y-5`}
        >
          <div className="rounded-3xl border border-[#EAE5DB] bg-white p-5 sm:p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#F1ECE2]">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#F05A28]">
                  CALENDARIO DE HORARIOS ESPECIALES Y PERMISOS
                </p>
                <h3 className="mt-0.5 text-lg font-extrabold text-[#121316]">
                  {MONTH_NAMES[viewMonth.month]} {viewMonth.year}
                </h3>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setViewMonth((p) =>
                      p.month === 0
                        ? { year: p.year - 1, month: 11 }
                        : { year: p.year, month: p.month - 1 }
                    )
                  }
                  aria-label="Mes anterior"
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] text-[#121316] hover:border-[#F05A28] cursor-pointer"
                >
                  <MaterialIcon name="chevron_left" size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const cr = getCostaRicaNow();
                    setViewMonth({ year: cr.year, month: cr.month });
                    setSelectedCalDate(cr.dateStr);
                  }}
                  className="rounded-xl border border-[#E5DFD5] bg-white px-3 py-1.5 text-xs font-bold text-[#121316] hover:border-[#F05A28] cursor-pointer"
                >
                  Hoy
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setViewMonth((p) =>
                      p.month === 11
                        ? { year: p.year + 1, month: 0 }
                        : { year: p.year, month: p.month + 1 }
                    )
                  }
                  aria-label="Mes siguiente"
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] text-[#121316] hover:border-[#F05A28] cursor-pointer"
                >
                  <MaterialIcon name="chevron_right" size={16} />
                </button>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-7 gap-1.5 text-center text-[10px] font-extrabold uppercase tracking-wider text-neutral-400">
              {WEEKDAYS.map((w) => (
                <div key={w} className="py-1">
                  {w}
                </div>
              ))}
            </div>

            <div className="mt-1 grid grid-cols-7 gap-1.5">
              {monthCells.map((cell) => {
                const inDraftRange =
                  canConfigure &&
                  startDate <= cell.dateStr &&
                  cell.dateStr <= endDate;
                const dayGrants = grants.filter(
                  (g) =>
                    g.active &&
                    g.startDate <= cell.dateStr &&
                    cell.dateStr <= g.endDate
                );
                const isSelected = cell.dateStr === selectedCalDate;

                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    onClick={() => handleCalendarDayClick(cell.dateStr)}
                    className={`min-h-[70px] rounded-xl border p-1.5 text-left transition-all cursor-pointer flex flex-col ${
                      isSelected
                        ? "border-2 border-[#F05A28] bg-[#FFF8F4]"
                        : inDraftRange
                        ? kind === "permiso"
                          ? "border-emerald-300 bg-emerald-50/70"
                          : "border-violet-300 bg-violet-50/70"
                        : cell.inMonth
                        ? "border-[#EAE5DB] bg-white hover:border-[#F05A28]/50"
                        : "border-transparent bg-neutral-50/60 opacity-45"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-extrabold text-[#121316]">
                        {cell.dayNum}
                      </span>
                      {dayGrants.length > 0 && (
                        <span className="rounded-full bg-[#121316] px-1.5 text-[9px] font-black text-white">
                          {dayGrants.length}
                        </span>
                      )}
                    </div>

                    <div className="mt-1 space-y-0.5 overflow-hidden">
                      {dayGrants.slice(0, 2).map((g) => (
                        <div
                          key={g.id}
                          className={`truncate rounded px-1 py-0.5 text-[9px] font-bold ${
                            g.kind === "permiso"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-violet-100 text-violet-800"
                          }`}
                        >
                          {g.targetName.split(" ")[0]} ·{" "}
                          {g.kind === "permiso" ? "Permiso" : formatShiftLabel(g.shift)}
                        </div>
                      ))}
                      {dayGrants.length > 2 && (
                        <span className="block text-[9px] font-bold text-[#F05A28]">
                          +{dayGrants.length - 2} más
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {grantsOnSelectedDay.length > 0 && (
              <div className="mt-4 rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2] p-4 space-y-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-500">
                  Activos el {selectedCalDate}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {grantsOnSelectedDay.map((g) => (
                    <div
                      key={g.id}
                      className="rounded-xl border border-[#EAE5DB] bg-white p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-[#121316] truncate">
                          {g.targetName}
                        </span>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            g.kind === "permiso"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-violet-100 text-violet-800"
                          }`}
                        >
                          {g.kind === "permiso"
                            ? `Permiso · ${g.durationLabel || formatShiftLabel(g.shift)}`
                            : `H. Especial · ${formatShiftLabel(g.shift)}`}
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-600">{g.justification}</p>
                      <p className="text-[10px] font-bold text-neutral-500">
                        Asignado por: {g.assignedByName}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Lista completa de registros activos y pausados */}
          <div className="rounded-3xl border border-[#EAE5DB] bg-white p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-extrabold text-[#121316]">
                Registros configurados ({filteredGrants.length})
              </h3>
              <div className="flex rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] p-1 text-[11px] font-bold">
                {(
                  [
                    { id: "todos", label: "Todos" },
                    { id: "horario_especial", label: "Horarios especiales" },
                    { id: "permiso", label: "Permisos" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setListFilter(tab.id)}
                    className={`rounded-lg px-2.5 py-1 transition-colors cursor-pointer ${
                      listFilter === tab.id
                        ? "bg-[#121316] text-white"
                        : "text-neutral-600 hover:text-[#121316]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredGrants.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#E5DFD5] bg-[#FAF7F2]/60 p-8 text-center text-xs text-neutral-500">
                Aún no hay horarios especiales ni permisos configurados.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
                {filteredGrants.map((g) => (
                  <div
                    key={g.id}
                    className={`rounded-2xl border p-4 transition-colors ${
                      g.active
                        ? "border-[#EAE5DB] bg-[#FAF7F2]"
                        : "border-neutral-200 bg-neutral-50 opacity-65"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                              g.kind === "permiso"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-violet-100 text-violet-800"
                            }`}
                          >
                            {g.kind === "permiso"
                              ? `Permiso · ${g.durationLabel || formatShiftLabel(g.shift)}`
                              : `Horario especial · ${formatShiftLabel(g.shift)}`}
                          </span>
                          <span className="rounded-full border border-[#E5DFD5] bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#121316]">
                            Del {g.startDate} al {g.endDate}
                          </span>
                          {!g.active && (
                            <span className="rounded-full bg-neutral-200 px-2 py-0.5 text-[10px] font-bold text-neutral-700">
                              Pausado
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-extrabold text-[#121316]">
                          {g.targetName}{" "}
                          <span className="text-xs font-normal text-neutral-500">
                            · {g.targetDepartment}
                          </span>
                        </p>
                        <p className="text-xs text-neutral-700">{g.justification}</p>
                        <p className="text-[11px] font-bold text-[#F05A28]">
                          Asignado por: {g.assignedByName}
                        </p>
                      </div>

                      {canConfigure && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => AdminStateService.toggleSpecialSchedule(g.id)}
                            className="rounded-xl border border-[#E5DFD5] bg-white px-3 py-1.5 text-[11px] font-bold text-[#121316] hover:border-[#F05A28] cursor-pointer"
                          >
                            {g.active ? "Pausar" : "Activar"}
                          </button>
                          <button
                            type="button"
                            onClick={() => AdminStateService.deleteSpecialSchedule(g.id)}
                            aria-label="Eliminar registro"
                            className="rounded-xl border border-red-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            Eliminar
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
