"use client";

import React, { useEffect, useMemo, useState } from "react";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import { useCostaRicaClock } from "@/src/components/shared/ControlSessionAlert";
import { formatTime12hCR, getCostaRicaNow } from "@/src/lib/time/costaRicaTime";
import { AdminStateService } from "@/src/services/adminStateService";
import type {
  AgendaEvent,
  PasanteUser,
  SpecialScheduleGrant,
} from "@/src/services/adminTypes";
import { formatShiftLabel } from "./SpecialScheduleControlTab";

import { X } from "lucide-react";

interface RealTimeAgendaWorkspaceProps {
  mode: "pasante" | "lider" | "superadmin";
  userEmail: string;
  userName: string;
  userDepartment: string;
  canSwitchDepartment?: boolean;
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

const EVENT_TYPE_META: Record<
  AgendaEvent["type"],
  { label: string; pill: string; dot: string; cardBorder: string }
> = {
  actividad: {
    label: "Actividad diaria",
    pill: "bg-emerald-500/15 text-emerald-700 border-emerald-500/30",
    dot: "bg-emerald-500",
    cardBorder: "border-l-emerald-500",
  },
  entrega: {
    label: "Entrega / Hito",
    pill: "bg-[#F05A28]/15 text-[#F05A28] border-[#F05A28]/30",
    dot: "bg-[#F05A28]",
    cardBorder: "border-l-[#F05A28]",
  },
  mentoria: {
    label: "Mentoría",
    pill: "bg-neutral-900/10 text-neutral-900 border-neutral-900/20",
    dot: "bg-[#121316]",
    cardBorder: "border-l-[#121316]",
  },
  equipo: {
    label: "Info / Sesión",
    pill: "bg-blue-600/15 text-blue-700 border-blue-600/30",
    dot: "bg-blue-600",
    cardBorder: "border-l-blue-600",
  },
  reunion: {
  label: "Reunión",
  pill: "bg-fuchsia-500/15 text-fuchsia-700 border-fuchsia-500/30",
  dot: "bg-fuchsia-500",
  cardBorder: "border-l-fuchsia-500",
},
};

function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function formatReadableDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getMonthGrid(year: number, month: number) {
  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7; // Lunes = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();

  const cells: {
    dateStr: string;
    dayNumber: number;
    inCurrentMonth: boolean;
  }[] = [];

  for (let i = startOffset - 1; i >= 0; i--) {
    const dayNum = prevMonthDays - i;
    const d = new Date(year, month - 1, dayNum);
    cells.push({
      dateStr: toDateStr(d),
      dayNumber: dayNum,
      inCurrentMonth: false,
    });
  }

  for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
    const d = new Date(year, month, dayNum);
    cells.push({
      dateStr: toDateStr(d),
      dayNumber: dayNum,
      inCurrentMonth: true,
    });
  }

  const remaining = (7 - (cells.length % 7)) % 7;
  for (let dayNum = 1; dayNum <= remaining; dayNum++) {
    const d = new Date(year, month + 1, dayNum);
    cells.push({
      dateStr: toDateStr(d),
      dayNumber: dayNum,
      inCurrentMonth: false,
    });
  }

  return cells;
}

export function RealTimeAgendaWorkspace({
  mode,
  userEmail,
  userName,
  userDepartment,
  canSwitchDepartment = false,
}: RealTimeAgendaWorkspaceProps) {
  const crLive = useCostaRicaClock(1000);
  const crInitial = useMemo(() => getCostaRicaNow(), []);
  const todayStr = crInitial.dateStr;
  const [viewDate, setViewDate] = useState(() => ({
    year: crInitial.year,
    month: crInitial.month,
  }));
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);

  const [events, setEvents] = useState<AgendaEvent[]>([]);
  const [specialSchedules, setSpecialSchedules] = useState<
    SpecialScheduleGrant[]
  >([]);
  const [pasantes, setPasantes] = useState<PasanteUser[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>(
    userDepartment || "Ingeniería - R&D"
  );
  const [authorFilter, setAuthorFilter] = useState<"all" | "lider" | "pasante">(
    "all"
  );
  const [internFocusEmail, setInternFocusEmail] = useState<string>("all");

  // Estado del formulario en tiempo real
  const [formDate, setFormDate] = useState<string>(todayStr);
  const [formTime, setFormTime] = useState<string>(crInitial.hhmm || "09:30");
  const [formType, setFormType] = useState<AgendaEvent["type"]>(
    mode === "pasante" ? "actividad" : "equipo"
  );
  const [formTitle, setFormTitle] = useState<string>("");
  const [formDescription, setFormDescription] = useState<string>("");
  const [formTargetEmail, setFormTargetEmail] = useState<string>("all");
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [isComposerOpen, setIsComposerOpen] = useState<boolean>(false);
  const [isComposerReunionOpen, setIsComposerReunionOpen] = useState<boolean>(false);

  // Estado del formulario de reunion
  const [selectedEmails, setSelectedEmails] = useState<string[]>([]);
  // Los que todavía se pueden agregar (los que van en el select)
  const availableParticipants = pasantes.filter(
    (p) =>
      !selectedEmails.some(
        (email) => email.toLowerCase() === p.email.toLowerCase()
      )
  );
  // Los que todavía se pueden agregar (los que van en el select)
  const selectedParticipants = selectedEmails.flatMap((email) => {
    const participant = pasantes.find(
      (p) => p.email.toLowerCase() === email.toLowerCase()
    );
    if (participant) return [participant];
    if (email.toLowerCase() === userEmail.toLowerCase()) {
      return [{ id: `creator-${email}`, name: userName || email, email }];
    }
    return [];
  });
  const handleAddParticipant = (e: React.ChangeEvent<HTMLSelectElement>) => {
  const value = e.target.value;
  if (!value) return;

  if (value === "all") {
    setSelectedEmails((prev) => {
      const emails = deptPasantes.map((p) => p.email);
      if (prev.some((email) => email.toLowerCase() === userEmail.toLowerCase())) {
        emails.push(userEmail);
      }
      return Array.from(
        new Map(
          emails.map((email) => [email.toLowerCase(), email])
        ).values()
      );
    });
  } else {
    setSelectedEmails((prev) => [...prev, value]);
  }
};

const handleRemoveParticipant = (email: string) => {
  setSelectedEmails((prev) => prev.filter((e) => e !== email));
};

  useEffect(() => {
    if (!isComposerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsComposerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isComposerOpen]);

  useEffect(() => {
    const sync = () => {
      setEvents(AdminStateService.getAgenda());
      setSpecialSchedules(AdminStateService.getSpecialSchedules());
      setPasantes(AdminStateService.getPasantes());
      setDepartments(
        AdminStateService.getDepartments().filter((d) => d !== "Sin asignar")
      );
    };

    const timer = window.setTimeout(sync, 0);
    const unsubscribe = AdminStateService.subscribeLiveState(sync, 1500);
    return () => {
      window.clearTimeout(timer);
      unsubscribe();
    };
  }, []);

  const activeDepartment = canSwitchDepartment
    ? selectedDeptFilter
    : userDepartment || "Ingeniería - R&D";

  // Pasantes pertenecientes al departamento activo
  const deptPasantes = useMemo(() => {
    return pasantes.filter((p) => {
      if (p.status === "pendiente_departamento" || p.department === "Sin asignar") {
        return false;
      }
      if (activeDepartment === "Todos") return true;
      return p.department === activeDepartment;
    });
  }, [activeDepartment, pasantes]);

  // Eventos filtrados por departamento y privacidad de pasante asignado
  const scopedEvents = useMemo(() => {
    return events
      .filter((ev) => {
        if (activeDepartment !== "Todos") {
          const evDept = ev.department || "Ingeniería - R&D";
          if (evDept !== activeDepartment && evDept !== "Todos") {
            return false;
          }
        }
        if (
          mode === "pasante"
        ) {
          const cleanUser = userEmail.toLowerCase();
          const isAuthor = ev.authorEmail.toLowerCase() === cleanUser;
          const isParticipant = ev.participants?.some(
            (participant) => participant.email.toLowerCase() === cleanUser
          );
          const isTargetedEvent =
            ev.targetPasanteEmail &&
            ev.targetPasanteEmail !== "all" &&
            ev.targetPasanteEmail.toLowerCase() !== cleanUser;

          if (
            (ev.participants && !isParticipant && !isAuthor) ||
            (isTargetedEvent && !isAuthor)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return (a.time || "").localeCompare(b.time || "");
      });
  }, [activeDepartment, events, mode, userEmail]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, AgendaEvent[]>();
    for (const ev of scopedEvents) {
      const key = ev.date || todayStr;
      const list = map.get(key) || [];
      list.push(ev);
      map.set(key, list);
    }
    return map;
  }, [scopedEvents, todayStr]);

  const scopedSpecialGrants = useMemo(() => {
    const cleanUser = userEmail.toLowerCase();
    return specialSchedules.filter((g) => {
      if (!g.active) return false;
      const tEmail = (g.targetEmail || "").toLowerCase();
      if (mode === "pasante") {
        return tEmail === "all" || tEmail === cleanUser;
      }
      if (activeDepartment !== "Todos") {
        if (
          tEmail !== "all" &&
          g.targetDepartment !== "Todos" &&
          g.targetDepartment !== activeDepartment
        ) {
          return false;
        }
      }
      if (
        internFocusEmail !== "all" &&
        tEmail !== "all" &&
        tEmail !== internFocusEmail.toLowerCase()
      ) {
        return false;
      }
      return true;
    });
  }, [activeDepartment, internFocusEmail, mode, specialSchedules, userEmail]);

  const selectedDayGrants = useMemo(() => {
    return scopedSpecialGrants.filter(
      (g) => g.startDate <= selectedDate && selectedDate <= g.endDate
    );
  }, [scopedSpecialGrants, selectedDate]);

  const selectedDayEvents = useMemo(() => {
    const list = eventsByDate.get(selectedDate) || [];
    return list.filter((ev) => {
      if (authorFilter === "lider" && ev.authorRole === "pasante") return false;
      if (authorFilter === "pasante" && ev.authorRole !== "pasante") return false;
      if (
        internFocusEmail !== "all" &&
        ev.authorEmail.toLowerCase() !== internFocusEmail.toLowerCase() &&
        ev.targetPasanteEmail?.toLowerCase() !== internFocusEmail.toLowerCase()
      ) {
        return false;
      }
      return true;
    });
  }, [authorFilter, eventsByDate, internFocusEmail, selectedDate]);

  // Actividades registradas HOY por los pasantes del departamento
  const todayEvents = useMemo(
    () => eventsByDate.get(todayStr) || [],
    [eventsByDate, todayStr]
  );

  const monthCells = useMemo(
    () => getMonthGrid(viewDate.year, viewDate.month),
    [viewDate.month, viewDate.year]
  );

  function handleSelectDate(dateStr: string) {
    setSelectedDate(dateStr);
    setFormDate(dateStr);
  }

  function handlePrevMonth() {
    setViewDate((prev) =>
      prev.month === 0
        ? { year: prev.year - 1, month: 11 }
        : { year: prev.year, month: prev.month - 1 }
    );
  }

  function handleNextMonth() {
    setViewDate((prev) =>
      prev.month === 11
        ? { year: prev.year + 1, month: 0 }
        : { year: prev.year, month: prev.month + 1 }
    );
  }

  function handleJumpToToday() {
    const crNow = getCostaRicaNow();
    setViewDate({ year: crNow.year, month: crNow.month });
    setSelectedDate(crNow.dateStr);
    setFormDate(crNow.dateStr);
  }

  function handleSubmitEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!formTitle.trim()) return;

    const targetDept =
      activeDepartment === "Todos"
        ? userDepartment || "Todos"
        : activeDepartment;

    AdminStateService.addAgendaEvent({
      date: formDate || selectedDate,
      time: formTime || "09:00",
      title: formTitle.trim(),
      description: formDescription.trim() || undefined,
      type: formType,
      department: targetDept,
      authorName: userName || (mode === "pasante" ? "Pasante" : "Supervisor"),
      authorEmail: userEmail,
      authorRole: mode,
      targetPasanteEmail:
        mode === "pasante" ? undefined : formTargetEmail || "all",
      completed: false,
    });

    setSelectedDate(formDate || selectedDate);
    setFormTitle("");
    setFormDescription("");
    setIsComposerOpen(false);
    setSavedNotice(
      mode === "pasante"
        ? "Actividad añadida en tiempo real. Tu líder ya puede verla en su agenda."
        : "Información publicada en tiempo real en la agenda del departamento."
    );
    window.setTimeout(() => setSavedNotice(null), 3500);
  }

  function handleSubmitReunionEvent(e: React.FormEvent) {
  e.preventDefault();

  if (!formTitle.trim()) return;

  if (selectedEmails.length === 0) {
    setSavedNotice("Selecciona al menos un participante.");
    window.setTimeout(() => setSavedNotice(null), 3500);
    return;
  }

  const targetDept =
    activeDepartment === "Todos"
      ? userDepartment || "Todos"
      : activeDepartment;

  const participants = selectedEmails.map((email) => {
    const participant = deptPasantes.find(
      (pasante) => pasante.email.toLowerCase() === email.toLowerCase()
    );

    return {
      email,
      name:
        participant?.name ||
        (email.toLowerCase() === userEmail.toLowerCase() ? userName : "") ||
        email,
      response: "pending" as const,
    };
  });

  AdminStateService.addAgendaEvent({
    date: formDate || selectedDate,
    time: formTime || "09:00",
    title: formTitle.trim(),
    description: formDescription.trim() || undefined,
    type: "reunion",
    department: targetDept,
    authorName: userName || "Supervisor",
    authorEmail: userEmail,
    authorRole: mode,
    participants,
    meeting: {
      durationMinutes: 60,
    },
    completed: false,
  });

  setSelectedDate(formDate || selectedDate);
  setFormTitle("");
  setFormDescription("");
  setSelectedEmails([]);
  setIsComposerReunionOpen(false);

  setSavedNotice("Reunión publicada y participantes notificados.");
  window.setTimeout(() => setSavedNotice(null), 3500);
}

  

  const isLeaderOrAdmin = mode === "lider" || mode === "superadmin";

  return (
    <div className="space-y-6 pb-8">
      {/* Cabecera */}
      <div className="space-y-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>
                Agenda en vivo ·{" "}
                {activeDepartment === "Todos"
                  ? "Todos los sectores"
                  : activeDepartment}
              </span>
            </div>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#121316] tracking-tight">
              Agenda y Calendario de Actividades
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-[#6C707A]">
              {isLeaderOrAdmin
                ? "Publica sesiones e información para tu departamento y observa en tiempo real qué registran y hacen tus pasantes hoy."
                : "Consulta comunicados y eventos de tu departamento y registra tus actividades diarias en tiempo real."}
            </p>
          </div>

          {/* 1. Reloj oficial Centroamérica (CR) — solo hora */}
          <div className="self-start lg:self-auto flex items-center gap-3.5 rounded-2xl bg-[#131418] px-5 py-3.5 text-white shadow-lg border border-white/10 shrink-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F05A28]/20 text-[#F05A28]">
              <MaterialIcon name="schedule" size={22} />
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#F05A28]">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>Hora oficial Centroamérica (CR)</span>
              </div>
              <span className="mt-0.5 block font-mono text-2xl sm:text-3xl font-black tracking-tight text-white tabular-nums leading-none">
                {crLive ? crLive.formattedClock : crInitial.formattedClock}
              </span>
            </div>
          </div>
        </div>

        {/* 2 y 3. Barra alineada: Selector de departamento + Leyenda de categorías */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EAE5DB] bg-white px-4 py-2.5 shadow-2xs">
          <div className="flex items-center gap-2.5">
            {canSwitchDepartment ? (
              <div className="flex items-center gap-2">
                <MaterialIcon
                  name="apartment"
                  size={16}
                  className="text-[#F05A28]"
                />
                <select
                  value={selectedDeptFilter}
                  onChange={(e) => setSelectedDeptFilter(e.target.value)}
                  aria-label="Filtrar agenda por departamento"
                  className="rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] px-3 py-1.5 text-xs font-bold text-[#121316] outline-none focus:border-[#F05A28] cursor-pointer"
                >
                  <option value="Todos">Todos los departamentos</option>
                  {departments.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#121316]">
                <MaterialIcon
                  name="apartment"
                  size={15}
                  className="text-[#F05A28]"
                />
                <span>{activeDepartment}</span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-bold text-[#121316]">
            {(Object.keys(EVENT_TYPE_META) as AgendaEvent["type"][]).map(
              (t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-2 rounded-full border border-[#EAE5DB] bg-[#FAF7F2] px-3 py-1"
                >
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${EVENT_TYPE_META[t].dot}`}
                  />
                  <span>{EVENT_TYPE_META[t].label}</span>
                </span>
              )
            )}
            <span className="inline-flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-violet-800">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-violet-600" />
              <span>Horario especial</span>
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-emerald-800">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-600" />
              <span>Permiso</span>
            </span>
          </div>
        </div>
      </div>

      {savedNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-2xl border border-emerald-500/40 bg-[#131418]/95 px-4 py-3 text-xs font-bold text-white shadow-2xl backdrop-blur-md"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
            <MaterialIcon name="check_circle" size={18} filled />
          </span>
          <span className="flex-1 leading-snug">{savedNotice}</span>
          <button
            type="button"
            onClick={() => setSavedNotice(null)}
            aria-label="Cerrar notificación"
            className="rounded-lg p-1 text-neutral-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <MaterialIcon name="close" size={14} />
          </button>
        </div>
      )}

      {/* Calendario Mensual Interactivo de esquina a esquina */}
      <section className="w-full rounded-3xl border border-[#EAE5DB] bg-white p-5 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#F1ECE2]">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F05A28]/10 text-[#F05A28]">
              <MaterialIcon name="calendar_month" size={20} />
            </span>
            <div>
              <h2 className="text-lg font-extrabold text-[#121316]">
                {MONTH_NAMES[viewDate.month]} {viewDate.year}
              </h2>
              <p className="text-[11px] text-[#6C707A]">
                Haz clic en cualquier día para ver actividades o usa el botón + para agregar
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Mes anterior"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] text-[#121316] hover:border-[#F05A28] hover:text-[#F05A28] cursor-pointer"
            >
              <MaterialIcon name="chevron_left" size={16} />
            </button>
            <button
              type="button"
              onClick={handleJumpToToday}
              className="rounded-xl border border-[#E5DFD5] bg-white px-3.5 py-2 text-xs font-bold text-[#121316] hover:border-[#F05A28] hover:text-[#F05A28] cursor-pointer"
            >
              Hoy
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Mes siguiente"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5DFD5] bg-[#FAF7F2] text-[#121316] hover:border-[#F05A28] hover:text-[#F05A28] cursor-pointer"
            >
              <MaterialIcon name="chevron_right" size={16} />
            </button>
            <button
              type="button"
              onClick={() => {
                setFormDate(selectedDate || todayStr);
                setIsComposerOpen(true);
              }}
              aria-label="Agregar a la agenda"
              title="Agregar actividad o comunicado a la agenda"
              className="ml-1.5 inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#F05A28] px-3.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#E04D1B] transition-colors cursor-pointer"
            >
              <MaterialIcon name="add" size={18} />
              <span>Actividad</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFormDate(selectedDate || todayStr);
                setSelectedEmails(userEmail ? [userEmail] : []);
                setIsComposerReunionOpen(true);
              }}
              aria-label="Agregar a la agenda"
              title="Agregar actividad o comunicado a la agenda"
              className="ml-1.5 inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#F05A28] px-3.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#E04D1B] transition-colors cursor-pointer"
            >
              <MaterialIcon name="add" size={18} />
              <span>Reunión</span>
            </button>
          </div>
        </div>

        {/* Encabezados de días */}
        <div className="mt-4 grid grid-cols-7 gap-2 text-center text-[11px] font-extrabold uppercase tracking-wider text-neutral-400">
          {WEEKDAYS.map((wd) => (
            <div key={wd} className="py-1.5">
              {wd}
            </div>
          ))}
        </div>

        {/* Celdas del calendario */}
        <div className="mt-1 grid grid-cols-7 gap-2">
          {monthCells.map((cell) => {
            const dayEvents = eventsByDate.get(cell.dateStr) || [];
            const dayGrants = scopedSpecialGrants.filter(
              (g) => g.startDate <= cell.dateStr && cell.dateStr <= g.endDate
            );
            const totalDayItems = dayEvents.length + dayGrants.length;
            const isToday = cell.dateStr === todayStr;
            const isSelected = cell.dateStr === selectedDate;

            return (
              <button
                key={cell.dateStr}
                type="button"
                onClick={() => handleSelectDate(cell.dateStr)}
                className={`group flex min-h-[92px] sm:min-h-[106px] flex-col items-stretch rounded-2xl border p-2 text-left transition-all cursor-pointer ${
                  isSelected
                    ? "border-2 border-[#F05A28] bg-[#FFF8F4] shadow-sm"
                    : isToday
                    ? "border-[#121316] bg-[#FAF7F2]"
                    : cell.inCurrentMonth
                    ? "border-[#EAE5DB] bg-white hover:border-[#F05A28]/50 hover:bg-[#FAF7F2]/60"
                    : "border-transparent bg-neutral-50/60 opacity-45 hover:opacity-80"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-lg text-xs font-extrabold ${
                      isToday
                        ? "bg-[#F05A28] text-white"
                        : isSelected
                        ? "bg-[#121316] text-white"
                        : "text-[#121316]"
                    }`}
                  >
                    {cell.dayNumber}
                  </span>

                  {totalDayItems > 0 && (
                    <span className="rounded-full bg-neutral-100 px-1.5 py-0.5 text-[10px] font-extrabold text-neutral-600">
                      {totalDayItems}
                    </span>
                  )}
                </div>

                <div className="mt-1.5 space-y-1 overflow-hidden">
                  {dayGrants.slice(0, 2).map((g) => (
                    <div
                      key={g.id}
                      className={`flex items-center gap-1 truncate rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                        g.kind === "permiso"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-violet-100 text-violet-800"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                          g.kind === "permiso" ? "bg-emerald-600" : "bg-violet-600"
                        }`}
                      />
                      <span className="truncate">
                        {g.kind === "permiso"
                          ? isLeaderOrAdmin
                            ? `${g.targetName.split(" ")[0]} · Permiso`
                            : "Permiso autorizado"
                          : isLeaderOrAdmin
                          ? `${g.targetName.split(" ")[0]} · H. Especial`
                          : `Horario especial · ${formatShiftLabel(g.shift)}`}
                      </span>
                    </div>
                  ))}
                  {dayEvents.slice(0, Math.max(0, 2 - dayGrants.length)).map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-center gap-1 truncate rounded-md bg-[#FAF7F2] px-1.5 py-0.5 text-[10px] font-semibold text-[#121316]"
                    >
                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                          EVENT_TYPE_META[ev.type]?.dot || "bg-[#F05A28]"
                        }`}
                      />
                      <span className="truncate">{ev.title}</span>
                    </div>
                  ))}
                  {totalDayItems > 2 && (
                    <span className="block px-1 text-[9px] font-bold text-[#F05A28]">
                      +{totalDayItems - 2} más
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Parte inferior de lado a lado: para el líder muestra las 2 tarjetas grandes; para pasantes solo su día */}
      <div
        className={`grid grid-cols-1 gap-6 items-start ${
          isLeaderOrAdmin ? "lg:grid-cols-2" : ""
        }`}
      >
        {/* Lista de actividades del día seleccionado */}
        <section className="rounded-3xl border border-[#EAE5DB] bg-white p-6 sm:p-7 shadow-sm flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#F1ECE2] pb-4">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#F05A28]">
                {selectedDate === todayStr ? "HOY · DÍA EN CURSO" : "FECHA SELECCIONADA"}
              </p>
              <h2 className="mt-0.5 text-lg font-extrabold capitalize text-[#121316]">
                {formatReadableDate(selectedDate)}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: "all" as const, label: "Todos" },
                { id: "lider" as const, label: "Del líder" },
                { id: "pasante" as const, label: "De pasantes" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAuthorFilter(tab.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    authorFilter === tab.id
                      ? "bg-[#121316] text-white"
                      : "border border-[#EAE5DB] bg-[#FAF7F2] text-neutral-600 hover:text-[#121316]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {internFocusEmail !== "all" && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#F05A28]/30 bg-[#FFF5EF] px-3.5 py-2 text-xs font-bold text-[#121316]">
              <span className="truncate">Filtrando: {internFocusEmail}</span>
              <button
                type="button"
                onClick={() => setInternFocusEmail("all")}
                className="shrink-0 text-[#F05A28] underline cursor-pointer"
              >
                Ver todos
              </button>
            </div>
          )}

          {selectedDayGrants.length > 0 && (
            <div className="space-y-2.5">
              {selectedDayGrants.map((g) => (
                <div
                  key={g.id}
                  className={`rounded-2xl border border-l-4 p-3.5 ${
                    g.kind === "permiso"
                      ? "border-emerald-200 border-l-emerald-600 bg-emerald-50/70"
                      : "border-violet-200 border-l-violet-600 bg-violet-50/70"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold text-white ${
                          g.kind === "permiso" ? "bg-emerald-600" : "bg-violet-600"
                        }`}
                      >
                        {g.kind === "permiso"
                          ? `Permiso · ${g.durationLabel || formatShiftLabel(g.shift)}`
                          : `Horario especial · ${formatShiftLabel(g.shift)}`}
                      </span>
                      <span className="rounded-full border border-[#EAE5DB] bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#121316]">
                        Del {g.startDate} al {g.endDate}
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-neutral-700">
                      {g.targetName}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs font-semibold text-[#121316]">
                    Justificación: {g.justification}
                  </p>
                  <p className="mt-0.5 text-[11px] font-bold text-[#F05A28]">
                    Asignado por: {g.assignedByName}
                  </p>
                </div>
              ))}
            </div>
          )}

          {selectedDayEvents.length === 0 && selectedDayGrants.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-[#E5DFD5] bg-[#FAF7F2]/60 p-8 text-center">
              <p className="text-sm font-bold text-[#121316]">
                No hay actividades registradas para este día
              </p>
              <p className="mt-1 text-xs text-[#6C707A]">
                Presiona el botón + Agregar arriba en la agenda para añadir una actividad o comunicado en tiempo real.
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
                  {selectedDayEvents.map((ev) => {
                    const meta = EVENT_TYPE_META[ev.type] || EVENT_TYPE_META.actividad;
                    const canModify =
                      isLeaderOrAdmin ||
                      ev.authorEmail.toLowerCase() === userEmail.toLowerCase();
                    const currentParticipant = ev.participants?.find(
                      (participant) =>
                        participant.email.toLowerCase() === userEmail.toLowerCase()
                    );
                    const attendanceCounts = ev.participants?.reduce(
                      (counts, participant) => {
                        counts[participant.response] += 1;
                        return counts;
                      },
                      { pending: 0, accepted: 0, declined: 0, maybe: 0 }
                    );

                    return (
                      <div
                        key={ev.id}
                        className={`rounded-2xl border border-[#EAE5DB] border-l-4 ${meta.cardBorder} bg-[#FAF7F2]/50 p-3.5 transition-all ${
                          ev.completed ? "opacity-65" : ""
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded-lg bg-[#121316] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                                {formatTime12hCR(ev.time)}
                              </span>
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.pill}`}
                              >
                                {meta.label}
                              </span>
                              <span className="rounded-full border border-[#EAE5DB] bg-white px-2 py-0.5 text-[10px] font-bold text-neutral-700">
                                {ev.authorName} (Creador)
                              </span>
                              {activeDepartment === "Todos" && ev.department && (
                                <span className="rounded-full bg-neutral-200 px-2 py-0.5 text-[10px] font-bold text-neutral-700">
                                  {ev.department}
                                </span>
                              )}
                              {ev.targetPasanteEmail && ev.targetPasanteEmail !== "all" && (
                                <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-bold text-purple-700">
                                  Para: {ev.targetPasanteEmail}
                                </span>
                              )}
                            </div>

                            <h3
                              className={`text-sm font-extrabold text-[#121316] ${
                                ev.completed ? "line-through" : ""
                              }`}
                            >
                              {ev.title}
                            </h3>

                            {ev.description && (
                              <p className="text-xs leading-relaxed text-[#4B5563]">
                                {ev.description}
                              </p>
                            )}
                            {ev.participants && ev.participants.length > 0 && (
                              <div className="space-y-1.5 pt-1">
                                <p className="text-[11px] font-extrabold text-[#121316]">
                                  Invitados
                                </p>
                                <ul className="flex flex-wrap gap-1.5">
                                  {ev.participants.map((participant) => (
                                    <li
                                      key={participant.email}
                                      className="rounded-full border border-[#E5DFD5] bg-white px-2.5 py-1 text-[10px] font-semibold text-neutral-700"
                                    >
                                      {participant.name} ·{" "}
                                      {participant.response === "accepted"
                                        ? "Asistirá"
                                        : participant.response === "declined"
                                        ? "No asistirá"
                                        : participant.response === "maybe"
                                        ? "Quizás"
                                        : "Pendiente"}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                            {currentParticipant && (
                              <div className="space-y-2 pt-1">
                                <p className="text-xs font-bold text-[#121316]">
                                  Tu respuesta:{" "}
                                  {currentParticipant.response === "accepted"
                                    ? "Asistiré"
                                    : currentParticipant.response === "declined"
                                    ? "No asistiré"
                                    : currentParticipant.response === "maybe"
                                    ? "Quizás"
                                    : "Pendiente"}
                                </p>
                                <div className="flex flex-wrap gap-2">
                                  {(
                                    [
                                      { value: "accepted", label: "Asistiré" },
                                      { value: "maybe", label: "Quizás" },
                                      { value: "declined", label: "No asistiré" },
                                    ] as const
                                  ).map((option) => (
                                    <button
                                      key={option.value}
                                      type="button"
                                      aria-pressed={
                                        currentParticipant.response === option.value
                                      }
                                      onClick={() =>
                                        AdminStateService.respondAgendaMeeting(
                                          ev.id,
                                          userEmail,
                                          option.value
                                        )
                                      }
                                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                                        currentParticipant.response === option.value
                                          ? "border-[#F05A28] bg-[#F05A28] text-white"
                                          : "border-[#E5DFD5] bg-white text-neutral-700 hover:border-[#F05A28] hover:text-[#F05A28]"
                                      }`}
                                    >
                                      {option.label}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}
                            {attendanceCounts && (isLeaderOrAdmin || canModify) && (
                              <p className="pt-1 text-[11px] font-semibold text-neutral-600">
                                Asistencia: {attendanceCounts.accepted} confirmados ·{" "}
                                {attendanceCounts.pending} pendientes ·{" "}
                                {attendanceCounts.maybe} quizás ·{" "}
                                {attendanceCounts.declined} no asistirán
                              </p>
                            )}
                          </div>

                          {canModify && (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => AdminStateService.toggleAgendaEvent(ev.id)}
                                title={
                                  ev.completed
                                    ? "Marcar como pendiente"
                                    : "Marcar como completada"
                                }
                                className={`flex h-7 w-7 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                                  ev.completed
                                    ? "border-emerald-500 bg-emerald-500 text-white"
                                    : "border-[#E5DFD5] bg-white text-neutral-500 hover:border-emerald-500 hover:text-emerald-600"
                                }`}
                              >
                                <MaterialIcon name="check" size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => AdminStateService.deleteAgendaEvent(ev.id)}
                                title="Eliminar de la agenda"
                                className="flex h-7 w-7 items-center justify-center rounded-xl border border-[#E5DFD5] bg-white text-neutral-400 hover:border-red-300 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                              >
                                <MaterialIcon name="delete" size={14} />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Panel en tiempo real exclusivo del líder: ¿Qué hacen tus pasantes hoy? */}
            {isLeaderOrAdmin && (
              <section className="rounded-3xl border border-[#EAE5DB] bg-white p-6 sm:p-7 shadow-sm flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2 border-b border-[#F1ECE2] pb-4">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#F05A28]">
                      MONITOR EN VIVO · HOY
                    </span>
                    <h3 className="mt-0.5 text-lg font-extrabold text-[#121316]">
                      ¿Qué hacen tus pasantes hoy?
                    </h3>
                  </div>
                  <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-bold text-[#121316]">
                    {deptPasantes.length}
                  </span>
                </div>

                {deptPasantes.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center rounded-2xl border border-dashed border-[#E5DFD5] bg-[#FAF7F2]/60 p-8 text-center">
                    <p className="text-xs text-[#6C707A]">
                      Aún no hay pasantes activos asignados en este departamento.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
                    {deptPasantes.map((intern) => {
                      const internTodayNotes = todayEvents.filter(
                        (ev) =>
                          ev.authorEmail.toLowerCase() === intern.email.toLowerCase()
                      );
                      const isFocused =
                        internFocusEmail.toLowerCase() === intern.email.toLowerCase();

                      return (
                        <div
                          key={intern.id}
                          className={`rounded-2xl border p-3.5 transition-all ${
                            isFocused
                              ? "border-[#F05A28] bg-[#FFF8F4]"
                              : "border-[#EAE5DB] bg-[#FAF7F2]/60"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#121316] text-[11px] font-extrabold text-white">
                                {intern.name.slice(0, 2).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-extrabold text-[#121316]">
                                  {intern.name}
                                </p>
                                <div className="flex items-center gap-1.5 text-[10px] text-[#6C707A]">
                                  <span
                                    className={`h-1.5 w-1.5 rounded-full ${
                                      intern.connectedToday
                                        ? "bg-emerald-500"
                                        : "bg-neutral-400"
                                    }`}
                                  />
                                  <span className="truncate">
                                    {intern.lastConnection || "Sin conexión"} ·{" "}
                                    {intern.currentModuleTitle}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                setInternFocusEmail(
                                  isFocused ? "all" : intern.email
                                );
                                setSelectedDate(todayStr);
                              }}
                              className="shrink-0 rounded-lg border border-[#E5DFD5] bg-white px-2.5 py-1 text-[10px] font-bold text-[#121316] hover:border-[#F05A28] hover:text-[#F05A28] cursor-pointer"
                            >
                              {isFocused ? "Ver todos" : "Filtrar"}
                            </button>
                          </div>

                          <div className="mt-2.5 space-y-1.5">
                            {internTodayNotes.length === 0 ? (
                              <p className="rounded-xl border border-dashed border-[#E5DFD5] bg-white/70 px-3 py-2 text-[11px] text-neutral-500">
                                Sin registros añadidos a la agenda para hoy.
                              </p>
                            ) : (
                              internTodayNotes.map((ev) => (
                                <div
                                  key={ev.id}
                                  className="rounded-xl border border-[#EAE5DB] bg-white px-3 py-2 text-[11px]"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-bold text-[#121316] truncate">
                                      {formatTime12hCR(ev.time)} · {ev.title}
                                    </span>
                                    <span
                                      className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                                        ev.completed
                                          ? "bg-emerald-100 text-emerald-700"
                                          : "bg-amber-100 text-amber-800"
                                      }`}
                                    >
                                      {ev.completed ? "Listo" : "En curso"}
                                    </span>
                                  </div>
                                  {ev.description && (
                                    <p className="mt-1 text-[11px] text-[#6C707A] line-clamp-2">
                                      {ev.description}
                                    </p>
                                  )}
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
      </div>

      {/* Modal flotante al presionar el botón + */}
      {isComposerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Agregar a la agenda"
          onClick={() => setIsComposerOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmitEvent}
            className="w-full max-w-lg rounded-3xl bg-[#131418] p-6 sm:p-7 text-white shadow-2xl border border-white/10 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
                  TIEMPO REAL
                </p>
                <h3 className="text-base sm:text-lg font-black mt-0.5">
                  {isLeaderOrAdmin
                    ? "Publicar en agenda del equipo"
                    : "Añadir mi actividad / nota"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsComposerOpen(false)}
                aria-label="Cerrar formulario"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-neutral-300 hover:bg-[#F05A28] hover:text-white transition-colors cursor-pointer"
              >
                <MaterialIcon name="close" size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                  Fecha
                </label>
                <input
                  type="date"
                  required
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-white/[0.08] px-3 py-2 text-xs text-white outline-none focus:border-[#F05A28]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                  Hora (CR)
                </label>
                <input
                  type="time"
                  required
                  value={formTime}
                  onChange={(e) => setFormTime(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-white/[0.08] px-3 py-2 text-xs text-white outline-none focus:border-[#F05A28]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                Tipo de registro
              </label>
              <select
                value={formType}
                onChange={(e) =>
                  setFormType(e.target.value as AgendaEvent["type"])
                }
                className="w-full rounded-xl border border-white/15 bg-[#1C1E24] px-3 py-2.5 text-xs font-semibold text-white outline-none focus:border-[#F05A28]"
              >
                <option value="actividad">Actividad diaria / Avance</option>
                <option value="entrega">Entrega / Hito</option>
                <option value="mentoria">Mentoría técnica</option>
                <option value="equipo">Comunicado / Sesión de equipo</option>
              </select>
            </div>

            {isLeaderOrAdmin && (
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                  Dirigido a
                </label>
                <select
                  value={formTargetEmail}
                  onChange={(e) => setFormTargetEmail(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#1C1E24] px-3 py-2.5 text-xs font-semibold text-white outline-none focus:border-[#F05A28]"
                >
                  <option value="all">Todo el departamento ({activeDepartment})</option>
                  {deptPasantes.map((p) => (
                    <option key={p.id} value={p.email}>
                      {p.name} ({p.email})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                Título
              </label>
              <input
                type="text"
                required
                placeholder={
                  isLeaderOrAdmin
                    ? "Ej: Daily de seguimiento / Revisión Sprint"
                    : "Ej: Desarrollo de vistas CRM / Testing API"
                }
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-white/[0.08] p-2.5 text-xs text-white placeholder:text-neutral-500 outline-none focus:border-[#F05A28]"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                Información / Detalles
              </label>
              <textarea
                rows={3}
                placeholder={
                  isLeaderOrAdmin
                    ? "Instrucciones, enlace de reunión o notas para tus pasantes..."
                    : "Describe qué estás haciendo hoy o información relevante para tu líder..."
                }
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-white/[0.08] p-2.5 text-xs text-white placeholder:text-neutral-500 outline-none focus:border-[#F05A28] resize-none"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-2xl bg-[#F05A28] py-3 text-xs font-bold text-white shadow-md hover:bg-[#E04D1B] transition-colors cursor-pointer"
            >
              {isLeaderOrAdmin ? "Publicar en agenda" : "Guardar en agenda"}
            </button>
          </form>
        </div>
      )}

      {/* Modal flotante al presionar el botón de reunion + */}
      {isComposerReunionOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Agregar a la agenda"
          onClick={() => setIsComposerReunionOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmitReunionEvent}
            className="w-full max-w-lg rounded-3xl bg-[#131418] p-6 sm:p-7 text-white shadow-2xl border border-white/10 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#F05A28]">
                  TIEMPO REAL
                </p>
                <h3 className="text-base sm:text-lg font-black mt-0.5">
                  Agendar Reunión
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsComposerReunionOpen(false)}
                aria-label="Cerrar formulario"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-neutral-300 hover:bg-[#F05A28] hover:text-white transition-colors cursor-pointer"
              >
                <MaterialIcon name="close" size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                  Fecha
                </label>
                <input
                  type="date"
                  required
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-white/[0.08] px-3 py-2 text-xs text-white outline-none focus:border-[#F05A28]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                  Hora (CR)
                </label>
                <input
                  type="time"
                  required
                  value={formTime}
                  onChange={(e) => setFormTime(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-white/[0.08] px-3 py-2 text-xs text-white outline-none focus:border-[#F05A28]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                Agregar Participantes
              </label>

              <select
                value=""
                onChange={handleAddParticipant}
                disabled={availableParticipants.length === 0}
                className="w-full rounded-xl border border-white/15 bg-[#1C1E24] px-3 py-2.5 text-xs font-semibold text-white outline-none focus:border-[#F05A28] disabled:opacity-50"
              >
                <option value="" disabled>
                  {availableParticipants.length === 0
                    ? "No quedan participantes por agregar"
                    : "Seleccionar participante..."}
                </option>
                {availableParticipants.length > 0 && (
                  <option value="all">Todo el departamento ({activeDepartment})</option>
                )}
                {availableParticipants.map((p) => (
                  <option key={p.id} value={p.email}>
                    {p.name} ({p.email}) - {p.department}
                  </option>
                ))}
              </select>

              {selectedParticipants.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {selectedParticipants.map((p) => (
                    <li
                      key={p.id}
                      className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 py-1 pl-3 pr-1.5 text-xs font-semibold text-white"
                    >
                      <span>{p.name}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveParticipant(p.email)}
                        aria-label={`Quitar a ${p.name}`}
                        className="rounded-full p-0.5 text-neutral-400 transition hover:bg-white/10 hover:text-[#F05A28]"
                      >
                        <X size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                Título
              </label>
              <input
                type="text"
                required
                placeholder={
                  isLeaderOrAdmin
                    ? "Ej: Daily de seguimiento / Revisión Sprint"
                    : "Ej: Desarrollo de vistas CRM / Testing API"
                }
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-white/[0.08] p-2.5 text-xs text-white placeholder:text-neutral-500 outline-none focus:border-[#F05A28]"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                Información / Detalles
              </label>
              <textarea
                rows={3}
                placeholder={
                  isLeaderOrAdmin
                    ? "Instrucciones, enlace de reunión o notas para tus pasantes..."
                    : "Describe qué estás haciendo hoy o información relevante para tu líder..."
                }
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-white/[0.08] p-2.5 text-xs text-white placeholder:text-neutral-500 outline-none focus:border-[#F05A28] resize-none"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-2xl bg-[#F05A28] py-3 text-xs font-bold text-white shadow-md hover:bg-[#E04D1B] transition-colors cursor-pointer"
            >
              {isLeaderOrAdmin ? "Publicar en agenda" : "Guardar en agenda"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
