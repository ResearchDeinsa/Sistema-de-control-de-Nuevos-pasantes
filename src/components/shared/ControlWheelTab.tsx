"use client";

import React, { useEffect, useMemo, useState } from "react";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import { getCostaRicaNow } from "@/src/lib/time/costaRicaTime";
import { AdminStateService } from "@/src/services/adminStateService";
import {
  isCapitalHumanoDepartment,
  type AttendanceShift,
  type ControlWheelEntry,
  type ControlWheelNote,
  type LeaderUser,
  type PasanteUser,
} from "@/src/services/adminTypes";

interface WheelParticipant {
  id: string;
  name: string;
  email: string;
  role: "lider" | "pasante";
}

const WHEEL_COLORS = [
  "#F05A28",
  "#121316",
  "#0EA5E9",
  "#10B981",
  "#8B5CF6",
  "#F59E0B",
  "#EC4899",
  "#14B8A6",
  "#6366F1",
  "#EF4444",
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSlice(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? "0" : "1";
  return [
    "M",
    cx,
    cy,
    "L",
    start.x,
    start.y,
    "A",
    r,
    r,
    0,
    largeArc,
    0,
    end.x,
    end.y,
    "Z",
  ].join(" ");
}

function getCurrentWeekMonToFri(todayStr: string): Array<{
  date: string;
  dayLabel: string;
}> {
  const [y, m, d] = todayStr.split("-").map(Number);
  if (!y || !m || !d) return [];
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const dow = dt.getUTCDay();
  const diffToMonday = dow === 0 ? -6 : 1 - dow;
  const mon = new Date(dt.getTime() + diffToMonday * 86400000);
  const labels = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"];
  return labels.map((dayLabel, idx) => {
    const cur = new Date(mon.getTime() + idx * 86400000);
    return {
      date: cur.toISOString().slice(0, 10),
      dayLabel,
    };
  });
}

function buildManualControlEntry(params: {
  dateStr: string;
  shift: AttendanceShift;
  picked: WheelParticipant;
  cycleNumber: number;
  userName: string;
}): ControlWheelEntry {
  const now = Date.now();
  return {
    id: `wheel-manual-${params.dateStr}-${params.shift}-${now}`,
    date: params.dateStr,
    shift: params.shift,
    personId: params.picked.id,
    personName: params.picked.name,
    personEmail: params.picked.email,
    personRole: params.picked.role,
    cycleNumber: params.cycleNumber,
    selectedAt: now,
    selectedByName: params.userName,
  };
}

export function ControlWheelTab({
  userEmail = "",
  userName,
  canConfigureControl,
}: {
  userEmail?: string;
  userName: string;
  canConfigureControl: boolean;
}) {
  const [pasantes, setPasantes] = useState<PasanteUser[]>([]);
  const [leaders, setLeaders] = useState<LeaderUser[]>([]);
  const [history, setHistory] = useState<ControlWheelEntry[]>([]);
  const [notes, setNotes] = useState<ControlWheelNote[]>([]);
  const [noteInput, setNoteInput] = useState<string>("");
  const [noteBold, setNoteBold] = useState<boolean>(false);
  const [noteBullet, setNoteBullet] = useState<boolean>(false);
  const [selectedMember, setSelectedMember] = useState<WheelParticipant | null>(
    null
  );
  const [cycleNumber, setCycleNumber] = useState<number>(1);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedShift, setSelectedShift] =
    useState<AttendanceShift>("morning");

  const [rotationDeg, setRotationDeg] = useState<number>(0);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [winner, setWinner] = useState<ControlWheelEntry | null>(null);

  // Estado para marcar "No puede hacer la reunión" + razón
  const [excuseTargetId, setExcuseTargetId] = useState<string | null>(null);
  const [excuseReason, setExcuseReason] = useState<string>("");

  // Estado para botón "+" (elegir manualmente una persona para hacer la sesión)
  const [manualSlotKey, setManualSlotKey] = useState<string | null>(null);
  const [manualPersonEmail, setManualPersonEmail] = useState<string>("");

  useEffect(() => {
    const sync = () => {
      setPasantes(AdminStateService.getPasantes());
      setLeaders(AdminStateService.getLeaders());
      setHistory(AdminStateService.getControlWheelHistory());
      setNotes(AdminStateService.getControlWheelNotes());
      setCycleNumber(AdminStateService.getControlWheelCycle());
    };
    const todayCR = getCostaRicaNow().dateStr;
    const t = window.setTimeout(() => {
      sync();
      setSelectedDate((prev) => prev || todayCR);
    }, 0);
    const unsub = AdminStateService.subscribeLiveState(sync, 1800);
    return () => {
      window.clearTimeout(t);
      unsub();
    };
  }, []);

  const todayCR = selectedDate || getCostaRicaNow().dateStr;
  const weekDays = useMemo(() => getCurrentWeekMonToFri(todayCR), [todayCR]);

  // Pool exclusivo de Capital Humano (Líderes + Pasantes activos de Capital Humano)
  const capitalPool = useMemo<WheelParticipant[]>(() => {
    const byEmail = new Map<string, WheelParticipant>();

    for (const l of leaders) {
      if (isCapitalHumanoDepartment(l.sector) && l.status === "activo") {
        byEmail.set(l.email.toLowerCase(), {
          id: l.id,
          name: l.name,
          email: l.email,
          role: "lider",
        });
      }
    }

    for (const p of pasantes) {
      if (isCapitalHumanoDepartment(p.department) && p.status === "activo") {
        const key = p.email.toLowerCase();
        if (!byEmail.has(key)) {
          byEmail.set(key, {
            id: p.id,
            name: p.name,
            email: p.email,
            role: "pasante",
          });
        }
      }
    }

    return Array.from(byEmail.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [leaders, pasantes]);

  // Excluir únicamente a quienes ya hicieron la sesión en este ciclo SIN excusa
  const participatedEmailsInCycle = useMemo(() => {
    const set = new Set<string>();
    for (const h of history) {
      if (h.cycleNumber === cycleNumber && !h.excused) {
        set.add(h.personEmail.toLowerCase());
      }
    }
    return set;
  }, [history, cycleNumber]);

  const eligiblePool = useMemo(
    () =>
      capitalPool.filter(
        (p) => !participatedEmailsInCycle.has(p.email.toLowerCase())
      ),
    [capitalPool, participatedEmailsInCycle]
  );

  function handleSpin() {
    if (isSpinning || eligiblePool.length === 0) return;

    const pickedIndex = Math.floor(Math.random() * eligiblePool.length);
    const picked = eligiblePool[pickedIndex];
    const count = eligiblePool.length;
    const sliceAngle = 360 / count;
    const targetCenterAngle = pickedIndex * sliceAngle + sliceAngle / 2;

    const desiredMod = (360 - targetCenterAngle) % 360;
    const currentMod = ((rotationDeg % 360) + 360) % 360;
    const delta = (desiredMod - currentMod + 360) % 360;
    const spins = 5 * 360;
    const nextRotation = rotationDeg + spins + delta;

    setIsSpinning(true);
    setWinner(null);
    setRotationDeg(nextRotation);

    const effectiveDate = selectedDate || getCostaRicaNow().dateStr;
    const willFinishCycle = eligiblePool.length <= 1;

    window.setTimeout(() => {
      const entry: ControlWheelEntry = {
        id: `wheel-${effectiveDate}-${selectedShift}-${Date.now()}`,
        date: effectiveDate,
        shift: selectedShift,
        personId: picked.id,
        personName: picked.name,
        personEmail: picked.email,
        personRole: picked.role,
        cycleNumber,
        selectedAt: Date.now(),
        selectedByName: userName,
      };
      AdminStateService.addControlWheelEntry(
        entry,
        willFinishCycle ? cycleNumber + 1 : undefined
      );
      setHistory(AdminStateService.getControlWheelHistory());
      if (willFinishCycle) {
        setCycleNumber(cycleNumber + 1);
      }
      setWinner(entry);
      setIsSpinning(false);
    }, 4300);
  }

  function submitExcuse(entryId: string) {
    const cleanReason = excuseReason.trim();
    if (!cleanReason) return;
    AdminStateService.excuseControlWheelEntry(entryId, cleanReason, userName);
    setHistory(AdminStateService.getControlWheelHistory());
    if (winner?.id === entryId) {
      setWinner({ ...winner, excused: true, excuseReason: cleanReason });
    }
    setExcuseTargetId(null);
    setExcuseReason("");
  }

  function submitManualAssign(
    dateStr: string,
    shift: AttendanceShift,
    previousActiveEntry?: ControlWheelEntry
  ) {
    const picked = capitalPool.find(
      (p) => p.email.toLowerCase() === manualPersonEmail.toLowerCase()
    );
    if (!picked) return;

    if (previousActiveEntry) {
      AdminStateService.excuseControlWheelEntry(
        previousActiveEntry.id,
        "Cambio / voluntario asignado manualmente",
        userName
      );
    }

    const entry = buildManualControlEntry({
      dateStr,
      shift,
      picked,
      cycleNumber,
      userName,
    });

    const remainingAfter = eligiblePool.filter(
      (p) => p.email.toLowerCase() !== picked.email.toLowerCase()
    );
    const shouldAdvance = remainingAfter.length === 0;

    AdminStateService.addControlWheelEntry(
      entry,
      shouldAdvance ? cycleNumber + 1 : undefined
    );
    setHistory(AdminStateService.getControlWheelHistory());
    if (shouldAdvance) {
      setCycleNumber(cycleNumber + 1);
    }
    setWinner(entry);
    setManualSlotKey(null);
    setManualPersonEmail("");
  }

  function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    const clean = noteInput.trim();
    if (!clean) return;
    const formattedText = `${noteBullet ? "• " : ""}${
      noteBold ? `**${clean}**` : clean
    }`;
    const newNote: ControlWheelNote = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      authorName: userName,
      authorEmail: userEmail,
      text: formattedText,
      createdAt: Date.now(),
    };
    AdminStateService.addControlWheelNote(newNote);
    setNotes(AdminStateService.getControlWheelNotes());
    setNoteInput("");
  }

  return (
    <div className="space-y-6">
      {/* Encabezado centrado */}
      <div className="rounded-3xl border border-[#EAE5DB] bg-white px-6 py-6 shadow-2xs text-center flex flex-col items-center space-y-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 border border-orange-200 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
          <MaterialIcon name="casino" size={13} />
          CAPITAL HUMANO · ROTACIÓN AUTOMÁTICA LUNES A VIERNES
        </span>
        <h2 className="text-xl sm:text-2xl font-black tracking-tight text-[#121316]">
          Ruleta y Calendario Semanal de Sesión de Control
        </h2>
        <p className="text-xs sm:text-sm text-[#6C707A] max-w-2xl leading-relaxed">
          Participan líderes y pasantes de Capital Humano. Quien sale en un turno no repite hasta completar todo el ciclo; si alguien no puede asistir, puedes marcar su motivo para devolverlo a la ruleta.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <span className="rounded-full border border-[#EAE5DB] bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-extrabold text-[#121316]">
            Ciclo #{cycleNumber}
          </span>
          <span className="rounded-full bg-[#121316] px-3.5 py-1.5 text-xs font-extrabold text-white">
            {eligiblePool.length} / {capitalPool.length} disponibles
          </span>
          {canConfigureControl && (
            <button
              type="button"
              onClick={() => {
                AdminStateService.resetControlWheelCycle();
                setCycleNumber(AdminStateService.getControlWheelCycle());
                setWinner(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE5DB] bg-white px-3.5 py-1.5 text-xs font-bold text-[#121316] hover:border-[#F05A28] hover:text-[#F05A28] cursor-pointer"
            >
              <MaterialIcon name="restart_alt" size={15} />
              <span>Reiniciar ruleta</span>
            </button>
          )}
        </div>
      </div>

      {/* Ruleta + Equipo */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 rounded-3xl border border-[#EAE5DB] bg-white p-5 shadow-2xs flex flex-col items-center gap-4">
          <div className="w-full flex flex-wrap items-center justify-between gap-3 border-b border-[#F1ECE2] pb-3.5">
            <div className="flex items-center gap-2">
              <label className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-500">
                Fecha:
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-1.5 text-xs font-bold text-[#121316]"
              />
            </div>

            <div className="inline-flex rounded-xl border border-[#EAE5DB] bg-[#FAF7F2] p-1">
              <button
                type="button"
                onClick={() => setSelectedShift("morning")}
                className={`rounded-lg px-3 py-1 text-xs font-extrabold cursor-pointer ${
                  selectedShift === "morning"
                    ? "bg-[#121316] text-white"
                    : "text-[#6C707A]"
                }`}
              >
                Mañana (10:50 AM)
              </button>
              <button
                type="button"
                onClick={() => setSelectedShift("afternoon")}
                className={`rounded-lg px-3 py-1 text-xs font-extrabold cursor-pointer ${
                  selectedShift === "afternoon"
                    ? "bg-[#121316] text-white"
                    : "text-[#6C707A]"
                }`}
              >
                Tarde (3:50 PM)
              </button>
            </div>
          </div>

          {eligiblePool.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <MaterialIcon
                name="celebration"
                size={36}
                className="mx-auto text-[#F05A28]"
              />
              <p className="text-sm font-bold text-[#121316]">
                No hay participantes disponibles en este ciclo.
              </p>
            </div>
          ) : (
            <div className="relative flex flex-col items-center w-full space-y-3">
              <div className="text-center space-y-0.5">
                <h3 className="text-sm sm:text-base font-black text-[#121316]">
                  ¿Quién dirige hoy la Sesión de Control?
                </h3>
                <p className="text-xs text-[#6C707A]">
                  Gira la ruleta para sortear al responsable del turno de manera rotativa y justa.
                </p>
              </div>
              <div className="z-10 -mb-2.5 h-0 w-0 border-l-[13px] border-r-[13px] border-t-[22px] border-l-transparent border-r-transparent border-t-[#121316] drop-shadow" />

              <div className="relative h-[340px] w-[340px] sm:h-[385px] sm:w-[385px] rounded-full p-1.5 bg-gradient-to-br from-[#FAF7F2] to-[#EAE5DB] shadow-inner">
                <svg
                  viewBox="0 0 320 320"
                  className="h-full w-full drop-shadow-md"
                  style={{
                    transform: `rotate(${rotationDeg}deg)`,
                    transition: isSpinning
                      ? "transform 4.2s cubic-bezier(0.17, 0.67, 0.14, 0.99)"
                      : "none",
                  }}
                >
                  {eligiblePool.length === 1 ? (
                    <circle
                      cx="160"
                      cy="160"
                      r="154"
                      fill={WHEEL_COLORS[0]}
                      stroke="#ffffff"
                      strokeWidth="3"
                    />
                  ) : (
                    eligiblePool.map((person, idx) => {
                      const sliceAngle = 360 / eligiblePool.length;
                      const startAngle = idx * sliceAngle;
                      const endAngle = startAngle + sliceAngle;
                      const midAngle = startAngle + sliceAngle / 2;
                      const labelPos = polarToCartesian(160, 160, 98, midAngle);
                      const shortName =
                        person.name.split(" ").slice(0, 2).join(" ");

                      return (
                        <g key={person.id}>
                          <path
                            d={describeSlice(
                              160,
                              160,
                              154,
                              startAngle,
                              endAngle
                            )}
                            fill={WHEEL_COLORS[idx % WHEEL_COLORS.length]}
                            stroke="#ffffff"
                            strokeWidth="2.5"
                          />
                          <text
                            x={labelPos.x}
                            y={labelPos.y}
                            fill="#ffffff"
                            fontSize="10.5"
                            fontWeight="800"
                            textAnchor="middle"
                            dominantBaseline="middle"
                            transform={`rotate(${midAngle - 90}, ${labelPos.x}, ${labelPos.y})`}
                          >
                            {shortName.length > 14
                              ? `${shortName.slice(0, 13)}…`
                              : shortName}
                          </text>
                        </g>
                      );
                    })
                  )}
                  <circle
                    cx="160"
                    cy="160"
                    r="26"
                    fill="#121316"
                    stroke="#ffffff"
                    strokeWidth="4"
                  />
                  <circle cx="160" cy="160" r="8" fill="#F05A28" />
                </svg>
              </div>

              <button
                type="button"
                onClick={handleSpin}
                disabled={isSpinning || eligiblePool.length === 0}
                className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-[#F05A28] px-7 py-3 text-sm font-black text-white shadow-md hover:bg-[#d94d1e] disabled:opacity-60 transition-transform active:scale-95 cursor-pointer"
              >
                <MaterialIcon name="casino" size={18} />
                <span>
                  {isSpinning ? "Girando ruleta..." : "Girar ruleta ahora"}
                </span>
              </button>
            </div>
          )}

          {winner && !winner.excused && (
            <div className="w-full rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-center space-y-0.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
                SELECCIONADO · {winner.shift === "morning" ? "MAÑANA" : "TARDE"} ({winner.date})
              </p>
              <p className="text-base font-black text-[#121316]">
                {winner.personName}
              </p>
              <p className="text-[11px] text-emerald-800">
                {winner.personRole === "lider" ? "Líder" : "Pasante"} ·{" "}
                {winner.personEmail}
              </p>
            </div>
          )}
        </div>

        {/* Equipo Capital Humano en este ciclo + Note estilo Sticky Notes */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="rounded-3xl border border-[#EAE5DB] bg-white p-4 sm:p-5 shadow-2xs space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#6C707A]">
                Integrantes de Capital Humano (Ciclo #{cycleNumber})
              </h3>
              <span className="text-[10px] font-bold text-[#F05A28]">
                Clic para ver historial
              </span>
            </div>
            <div className="space-y-1.5 max-h-[168px] overflow-y-auto pr-1">
              {capitalPool.map((p) => {
                const done = participatedEmailsInCycle.has(
                  p.email.toLowerCase()
                );
                return (
                  <button
                    key={p.email}
                    type="button"
                    onClick={() => setSelectedMember(p)}
                    className={`w-full text-left flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition-colors cursor-pointer ${
                      done
                        ? "border-[#EAE5DB] bg-neutral-100 text-neutral-500 hover:border-[#F05A28]/50"
                        : "border-[#EAE5DB] bg-[#FAF7F2] text-[#121316] hover:border-[#F05A28]"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-bold truncate">{p.name}</p>
                      <p className="text-[10px] truncate">
                        {p.role === "lider" ? "Líder" : "Pasante"} · {p.email}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        done
                          ? "bg-neutral-200 text-neutral-600"
                          : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      {done ? "Ya participó" : "Disponible"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Note / Sticker estilo Sticky Notes oscuro + barra amarilla */}
          <div className="flex-1 flex flex-col overflow-hidden rounded-3xl border border-[#3F3F46] bg-[#2B2C30] shadow-lg">
            {/* Barra superior amarilla */}
            <div className="flex items-center justify-between gap-2 bg-[#E7B400] px-4 py-2.5 text-[#121316]">
              <div className="flex items-center gap-2">
                <MaterialIcon name="add" size={18} />
                <h3 className="text-xs font-black uppercase tracking-wider">
                  Note en vivo · Puntos para la sesión
                </h3>
              </div>
              <span className="rounded-full bg-[#121316]/15 px-2.5 py-0.5 text-[10px] font-black">
                {notes.length}
              </span>
            </div>

            {/* Cuerpo oscuro con scroll temprano */}
            <div className="flex-1 min-h-[190px] max-h-[250px] overflow-y-auto px-4 py-3 space-y-2.5 text-[#F3F4F6]">
              {notes.length === 0 ? (
                <p className="py-10 text-center text-xs text-neutral-400">
                  Sin notas aún. Escribe abajo los puntos o avisos para quien dirige hoy la sesión de control.
                </p>
              ) : (
                notes.map((n) => {
                  const isBoldLine =
                    n.text.includes("**") &&
                    n.text.replace(/^•\s*/, "").startsWith("**");
                  const displayText = n.text.replace(/\*\*/g, "");
                  return (
                    <div
                      key={n.id}
                      className="group rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs space-y-1 hover:border-[#E7B400]/50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-extrabold text-[#F5C518]">
                          {n.authorName}
                        </span>
                        {(canConfigureControl ||
                          n.authorEmail.toLowerCase() ===
                            userEmail.toLowerCase()) && (
                          <button
                            type="button"
                            onClick={() => {
                              AdminStateService.deleteControlWheelNote(n.id);
                              setNotes(AdminStateService.getControlWheelNotes());
                            }}
                            title="Eliminar nota"
                            className="text-[10px] font-bold text-neutral-400 hover:text-red-400 cursor-pointer"
                          >
                            Quitar
                          </button>
                        )}
                      </div>
                      <p
                        className={`leading-relaxed text-neutral-100 ${
                          isBoldLine ? "font-bold" : "font-normal"
                        }`}
                      >
                        {displayText}
                      </p>
                    </div>
                  );
                })
              )}
            </div>

            {/* Barra inferior de formato + entrada */}
            <form
              onSubmit={handleAddNote}
              className="border-t border-white/10 bg-[#232428] px-3 py-2.5 space-y-2"
            >
              <div className="flex gap-2">
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Escribe un punto o recordatorio para quien dirige..."
                  className="flex-1 rounded-xl border border-white/15 bg-[#18191C] px-3 py-2 text-xs text-white placeholder:text-neutral-400 focus:border-[#E7B400] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#E7B400] px-3.5 py-2 text-xs font-black text-[#121316] hover:bg-[#f5c518] transition-colors cursor-pointer"
                >
                  Agregar
                </button>
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => setNoteBold((b) => !b)}
                  title="Negrita"
                  className={`h-7 w-7 rounded-lg font-black transition-colors cursor-pointer ${
                    noteBold
                      ? "bg-[#E7B400] text-[#121316]"
                      : "text-neutral-400 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  B
                </button>
                <button
                  type="button"
                  onClick={() => setNoteBullet((b) => !b)}
                  title="Viñeta"
                  className={`h-7 w-7 rounded-lg font-bold transition-colors cursor-pointer ${
                    noteBullet
                      ? "bg-[#E7B400] text-[#121316]"
                      : "text-neutral-400 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  •
                </button>
                <span className="ml-auto text-[10px] text-neutral-400">
                  En vivo para Capital Humano
                </span>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Calendario Semanal Lunes a Viernes (con excusas y reemplazos) */}
      <section className="rounded-3xl border border-[#EAE5DB] bg-white p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1ECE2] pb-3">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#F05A28]">
              CALENDARIO SEMANAL (LUNES A VIERNES)
            </span>
            <h3 className="text-base sm:text-lg font-extrabold text-[#121316]">
              Registro de esta semana (se reinicia automáticamente la próxima)
            </h3>
          </div>
          <span className="rounded-full border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-1 text-xs font-bold text-[#121316]">
            {weekDays[0]?.date} al {weekDays[4]?.date}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {weekDays.map((day) => {
            const dayEntries = history.filter((h) => h.date === day.date);
            const isSelectedDay = day.date === todayCR;
            const shifts: Array<{ key: AttendanceShift; label: string; icon: string }> = [
              { key: "morning", label: "Mañana · 10:50 AM", icon: "wb_sunny" },
              { key: "afternoon", label: "Tarde · 3:50 PM", icon: "schedule" },
            ];

            return (
              <div
                key={day.date}
                className={`rounded-2xl border p-3.5 space-y-3 transition-all ${
                  isSelectedDay
                    ? "border-[#F05A28] bg-orange-50/40 shadow-sm ring-2 ring-[#F05A28]/10"
                    : "border-[#EAE5DB] bg-[#FAF7F2]/70"
                }`}
              >
                <div className="flex items-center justify-between gap-2 border-b border-[#EAE5DB] pb-2">
                  <div>
                    <p className="text-xs font-black text-[#121316]">
                      {day.dayLabel}
                    </p>
                    <p className="font-mono text-[10px] text-[#6C707A]">
                      {day.date}
                    </p>
                  </div>
                  {isSelectedDay && (
                    <span className="rounded-full bg-[#F05A28] px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-white">
                      Activo
                    </span>
                  )}
                </div>

                {shifts.map((sh) => {
                  const slotKey = `${day.date}::${sh.key}`;
                  const slotEntries = dayEntries.filter(
                    (e) => e.shift === sh.key
                  );
                  const activeEntry = slotEntries.find((e) => !e.excused);
                  const isManualOpen = manualSlotKey === slotKey;

                  return (
                    <div
                      key={sh.key}
                      className={`rounded-xl border p-2.5 text-[11px] space-y-2 ${
                        activeEntry
                          ? "border-emerald-200 bg-white shadow-2xs"
                          : "border-dashed border-[#E5DFD5] bg-white/70"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#F05A28]">
                          <MaterialIcon name={sh.icon} size={12} />
                          {sh.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setExcuseTargetId(null);
                            setManualSlotKey(isManualOpen ? null : slotKey);
                            setManualPersonEmail(
                              capitalPool[0]?.email || ""
                            );
                          }}
                          title="Elegir manualmente quién hace esta sesión"
                          aria-label={`Elegir persona para ${sh.label}`}
                          className="flex h-5 w-5 items-center justify-center rounded-md border border-[#EAE5DB] bg-[#FAF7F2] text-[#121316] hover:border-[#F05A28] hover:text-[#F05A28] cursor-pointer"
                        >
                          <MaterialIcon name="add" size={13} />
                        </button>
                      </div>

                      {isManualOpen && (
                        <div className="space-y-1.5 rounded-lg border border-[#EAE5DB] bg-[#FAF7F2] p-2">
                          <select
                            value={manualPersonEmail}
                            onChange={(e) =>
                              setManualPersonEmail(e.target.value)
                            }
                            aria-label="Seleccionar integrante"
                            className="w-full rounded-lg border border-[#EAE5DB] bg-white px-2 py-1 text-[10px] font-semibold text-[#121316]"
                          >
                            {capitalPool.map((p) => (
                              <option key={p.email} value={p.email}>
                                {p.name} ({p.role === "lider" ? "Líder" : "Pasante"})
                              </option>
                            ))}
                          </select>
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                submitManualAssign(
                                  day.date,
                                  sh.key,
                                  activeEntry
                                )
                              }
                              className="flex-1 rounded-lg bg-[#F05A28] py-1 text-[10px] font-extrabold text-white cursor-pointer"
                            >
                              Asignar
                            </button>
                            <button
                              type="button"
                              onClick={() => setManualSlotKey(null)}
                              className="rounded-lg border border-[#EAE5DB] bg-white px-2 py-1 text-[10px] font-bold text-neutral-600 cursor-pointer"
                            >
                              Cerrar
                            </button>
                          </div>
                        </div>
                      )}

                      {activeEntry ? (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#121316] text-[10px] font-black text-white">
                              {activeEntry.personName.slice(0, 2).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <p className="font-extrabold text-[#121316] truncate">
                                {activeEntry.personName}
                              </p>
                              <p className="text-[9px] text-neutral-500">
                                {activeEntry.personRole === "lider"
                                  ? "Líder"
                                  : "Pasante"}
                              </p>
                            </div>
                          </div>
                          {excuseTargetId === activeEntry.id ? (
                            <div className="space-y-1.5 pt-1">
                              <input
                                type="text"
                                value={excuseReason}
                                onChange={(e) =>
                                  setExcuseReason(e.target.value)
                                }
                                placeholder="Razón por la que no puede..."
                                className="w-full rounded-lg border border-[#EAE5DB] px-2 py-1 text-[10px] text-[#121316]"
                              />
                              <div className="flex gap-1">
                                <button
                                  type="button"
                                  onClick={() => submitExcuse(activeEntry.id)}
                                  className="flex-1 rounded-lg bg-[#121316] py-1 text-[10px] font-bold text-white cursor-pointer"
                                >
                                  Confirmar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setExcuseTargetId(null);
                                    setExcuseReason("");
                                  }}
                                  className="rounded-lg border border-[#EAE5DB] px-2 py-1 text-[10px] font-bold text-neutral-600 cursor-pointer"
                                >
                                  Cancelar
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setManualSlotKey(null);
                                setExcuseTargetId(activeEntry.id);
                                setExcuseReason("");
                              }}
                              className="w-full rounded-lg border border-amber-300 bg-amber-50/70 py-1 text-[10px] font-bold text-amber-800 hover:bg-amber-100 cursor-pointer"
                            >
                              No puede / Reemplazar
                            </button>
                          )}
                        </div>
                      ) : (
                        !isManualOpen && (
                          <p className="text-[10px] text-neutral-400">
                            Pendiente por asignar (usa + o la ruleta)
                          </p>
                        )
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </section>

      {/* Modal de historial individual al hacer clic en un perfil */}
      {selectedMember && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Historial de ${selectedMember.name}`}
          onClick={() => setSelectedMember(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[82vh] flex flex-col rounded-3xl border border-[#EAE5DB] bg-white shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between gap-3 bg-[#131418] px-6 py-4 text-white">
              <div>
                <h3 className="text-base font-extrabold">
                  {selectedMember.name}
                </h3>
                <p className="text-xs text-neutral-400">
                  {selectedMember.role === "lider" ? "Líder" : "Pasante"} ·{" "}
                  {selectedMember.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                aria-label="Cerrar historial"
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-neutral-300 hover:bg-[#F05A28] hover:text-white cursor-pointer"
              >
                <MaterialIcon name="close" size={16} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-2.5">
              {(() => {
                const memberEntries = history.filter(
                  (h) =>
                    h.personEmail.toLowerCase() ===
                    selectedMember.email.toLowerCase()
                );
                if (memberEntries.length === 0) {
                  return (
                    <p className="rounded-2xl border border-dashed border-[#E5DFD5] bg-[#FAF7F2] p-6 text-center text-xs text-neutral-500">
                      Este integrante aún no tiene sesiones de control registradas en la ruleta.
                    </p>
                  );
                }
                return memberEntries.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2]/70 p-3.5 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-[#121316]">
                        {m.date} · {m.shift === "morning" ? "Mañana" : "Tarde"}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                          m.excused
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {m.excused ? "No pudo asistir" : "Hizo / Asignado"}
                      </span>
                    </div>
                    {m.excused && (
                      <p className="text-[11px] text-amber-900">
                        Motivo: {m.excuseReason}{" "}
                        {m.replacedByName
                          ? `· Reemplazó: ${m.replacedByName}`
                          : ""}
                      </p>
                    )}
                  </div>
                ));
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
