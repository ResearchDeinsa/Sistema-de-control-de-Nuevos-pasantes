"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

/* Datos y utilidades */

const STORAGE_KEY = "control-interno:v1";

const STATUS = {
  iniciado: { label: "Iniciado", bg: "#DBEAFE", fg: "#1E40AF" },
  en_curso: { label: "En curso", bg: "#FFF1E0", fg: "#C2410C" },
  finalizado: { label: "Finalizado", bg: "#D1FAE5", fg: "#065F46" },
};

const JORNADAS = ["Matutina", "Vespertina"];
const MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

const uid = () => `t_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const pad = (n) => String(n).padStart(2, "0");

const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayISO = () => toISO(new Date());
const addDays = (iso, n) => {
  const [y, m, d] = iso.split("-").map(Number);
  return toISO(new Date(y, m - 1, d + n));
};
const fmtDate = (iso) => {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-");
  return `${d} ${MONTHS[Number(m) - 1]} ${y}`;
};
const esc = (s = "") =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function seedState() {
  const today = todayISO();
  const mk = (pm, description, status, due, area, i) => ({
    id: uid(),
    pm,
    description,
    status,
    dueDate: addDays(today, due),
    area,
    controlDate: today,
    jornada: "Matutina",
    createdAt: new Date(Date.now() + i).toISOString(),
  });
  return {
    session: { date: today, jornada: "Matutina" },
    tasks: [
      mk("Yahir", "Automatización del flujo de altas de pasantes en la plataforma interna", "finalizado", 0, "Growth", 0),
      mk("Mariano", "Integración de la API de Supabase con el módulo de reportes del tablero", "en_curso", 2, "Estrategia", 1),
      mk("Daniela", "Pruebas de regresión del formulario de captura y edición de tareas", "iniciado", 3, "Estrategia", 2),
      mk("Yahir", "Documentación del proceso de exportación del reporte diario", "en_curso", 1, "Desarrollo", 3),
      mk("Carlos", "Respaldo y limpieza de la base de datos de control interno", "iniciado", 4, "Desarrollo", 4),
    ],
  };
}

/** Sustituir por una llamada a tu API si lo conectas a un backend. */
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s?.tasks && s?.session) return s;
    }
  } catch {}
  return null;
}
function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

/* Exportación del reporte */

/** Arma el HTML del reporte (Carta vertical). mode: "word" | "pdf". */
function buildReportHtml(session, tasks, mode) {
  const rows = tasks
    .map((t, i) => {
      const st = STATUS[t.status];
      const border = i < tasks.length - 1 ? "border-bottom:1px solid #E7E1D8;" : "";
      return `<tr>
<td style="padding:12px 10px;${border}font-size:11px;font-weight:700;vertical-align:middle;color:#111111">${esc(t.pm)}</td>
<td style="padding:12px 10px;${border}font-size:11px;vertical-align:middle;color:#3A3A3A;line-height:1.45">${esc(t.description)}</td>
<td style="padding:12px 10px;${border}vertical-align:middle"><span style="background:${st.bg};color:${st.fg};font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px">${st.label}</span></td>
<td style="padding:12px 10px;${border}font-size:11px;vertical-align:middle;color:#111111;white-space:nowrap">${fmtDate(t.dueDate)}</td>
<td style="padding:12px 10px;${border}font-size:11px;vertical-align:middle;color:#111111">${esc(t.area)}</td>
</tr>`;
    })
    .join("");

  const th = "padding:10px;background:#F5F1EA;font-size:10px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:#6B6B6B;text-align:left";
  const showPage = tasks.length <= 9;

  const body = `
<div class="Section1" style="font-family:Inter,Arial,Helvetica,sans-serif;color:#111111">
  <table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse"><tr>
    <td style="vertical-align:top">
      <div style="font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#F25C1F">&#9632; Automatización Solución</div>
      <div style="font-size:28px;font-weight:800;margin-top:8px;color:#111111">Reporte diario de actividades</div>
      <div style="font-size:12px;color:#6B6B6B;margin-top:6px">Control interno del departamento</div>
    </td>
    <td align="right" style="vertical-align:top">
      <div style="font-size:10px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:#6B6B6B">Fecha de la jornada</div>
      <div style="font-size:18px;font-weight:800;margin-top:4px;color:#111111">${fmtDate(session.date)}</div>
    </td>
  </tr></table>
  <p style="font-size:15px;margin:18px 0 14px 0"><b>Jornada:</b> <span style="color:#3A3A3A">${session.jornada}</span></p>
  <div style="height:2px;background:#F25C1F;font-size:1px;line-height:2px">&nbsp;</div>
  <br/>
  <table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse">
    <tr>
      <th style="${th}">Project Manager</th><th style="${th}">Descripción</th><th style="${th}">Status</th><th style="${th}">Fecha de entrega</th><th style="${th}">Área</th>
    </tr>
    ${rows}
  </table>
  <br/>
  <table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border:1px solid #E7E1D8"><tr><td style="padding:12px 16px;height:90px;vertical-align:top">
    <div style="font-size:10px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:#6B6B6B">Observaciones del supervisor</div>
  </td></tr></table>
  <br/><br/><br/>
  <table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse"><tr>
    <td width="46%" style="border-top:1px solid #111111;padding-top:8px;font-size:11px;color:#6B6B6B">Elaboró · Project Manager</td>
    <td width="8%">&nbsp;</td>
    <td width="46%" style="border-top:1px solid #111111;padding-top:8px;font-size:11px;color:#6B6B6B">Revisó · Jefe de área</td>
  </tr></table>
  <br/>
  <table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border-top:1px solid #E7E1D8"><tr>
    <td style="padding-top:10px;font-size:10px;color:#6B6B6B">Documento generado automáticamente · TableroLab</td>
    <td align="right" style="padding-top:10px;font-size:10px;color:#6B6B6B">${showPage ? "Página 1 de 1" : ""}</td>
  </tr></table>
</div>`;

  const title = `Reporte diario · ${fmtDate(session.date)} · ${session.jornada}`;
  if (mode === "word") {
    return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8"><title>${esc(title)}</title>
<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->
<style>@page Section1{size:8.5in 11in;margin:0.6in 0.6in 0.6in 0.6in}div.Section1{page:Section1}</style></head>
<body>${body}</body></html>`;
  }
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>@page{size:8.5in 11in;margin:0.6in}body{margin:0}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head>
<body>${body}</body></html>`;
}

function exportWord(session, tasks) {
  const html = "\ufeff" + buildReportHtml(session, tasks, "word");
  const blob = new Blob([html], { type: "application/msword;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `control-interno-${session.date}-${session.jornada.toLowerCase()}.doc`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function exportPdf(session, tasks) {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  document.body.appendChild(frame);
  const doc = frame.contentWindow.document;
  doc.open();
  doc.write(buildReportHtml(session, tasks, "pdf"));
  doc.close();
  setTimeout(() => {
    frame.contentWindow.focus();
    frame.contentWindow.print(); // En el diálogo elige "Guardar como PDF"
  }, 350);
  setTimeout(() => frame.remove(), 60000);
}

/* Componentes base */

function Badge({ status }) {
  const s = STATUS[status] ?? STATUS.iniciado;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 12px 5px 10px", borderRadius: 999, background: s.bg, color: s.fg, fontSize: 12, fontWeight: 700, whiteSpace: "nowrap" }}>
      <i aria-hidden="true" style={{ width: 6, height: 6, borderRadius: "50%", background: s.fg, display: "inline-block" }} />
      {s.label}
    </span>
  );
}

function Btn({ variant = "secondary", style, children, ...rest }) {
  const [ring, setRing] = useState(false);
  const [hover, setHover] = useState(false);
  return (
    <button
      type="button"
      {...rest}
      onFocus={(e) => setRing(e.target.matches(":focus-visible"))}
      onBlur={() => setRing(false)}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        height: variant === "soft" ? 32 : 44,
        padding: variant === "soft" ? "0 12px" : "0 20px",
        borderRadius: variant === "soft" ? 8 : 12,
        border: variant === "secondary" ? "1px solid #E7E1D8" : "1px solid transparent",
        background:
          variant === "primary" ? (hover ? "#DC4F16" : "#F25C1F")
          : variant === "danger" ? "#C0392B"
          : variant === "soft" ? (hover ? "#ECE5D9" : "#F5F1EA")
          : hover ? "#F5F1EA" : "#FFFFFF",
        color: variant === "primary" || variant === "danger" ? "#FFFFFF" : "#111111",
        fontFamily: "inherit",
        fontSize: variant === "soft" ? 12 : 14,
        fontWeight: variant === "soft" ? 600 : 700,
        whiteSpace: "nowrap",
        cursor: rest.disabled ? "not-allowed" : "pointer",
        opacity: rest.disabled ? 0.5 : 1,
        outline: "none",
        boxShadow: ring ? "0 0 0 3px rgba(242,92,31,.35)" : "none",
        ...style,
      }}
    >
      {children}
    </button>
  );
}

function Field({ label, htmlFor, error, help, children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
      <label htmlFor={htmlFor} style={{ fontSize: 12, fontWeight: 700, color: "var(--team-text)" }}>{label}</label>
      {children}
      {error ? (
        <p role="alert" style={{ margin: 0, fontSize: 12, fontWeight: 600, color: "var(--team-danger)" }}>{error}</p>
      ) : help ? (
        <p style={{ margin: 0, fontSize: 12, color: "var(--team-muted)" }}>{help}</p>
      ) : null}
    </div>
  );
}

function TextInput({ invalid, multiline, ...rest }) {
  const [focus, setFocus] = useState(false);
  const Tag = multiline ? "textarea" : "input";
  return (
    <Tag
      {...rest}
      onFocus={(e) => { setFocus(true); rest.onFocus?.(e); }}
      onBlur={(e) => { setFocus(false); rest.onBlur?.(e); }}
      style={{
        width: "100%",
        boxSizing: "border-box",
        minHeight: multiline ? 104 : 48,
        padding: "12px 16px",
        background: "var(--team-surface)",
        border: `1px solid ${invalid ? "#C0392B" : focus ? "#F25C1F" : "var(--team-border)"}`,
        boxShadow: focus && !invalid ? "0 0 0 1px #F25C1F" : "none",
        borderRadius: 12,
        outline: "none",
        fontFamily: "inherit",
        fontSize: 14,
        color: "var(--team-text)",
        resize: multiline ? "vertical" : "none",
      }}
    />
  );
}

function Segmented({ value, onChange, options, label }) {
  return (
    <div role="radiogroup" aria-label={label} style={{ display: "inline-flex", gap: 4, padding: 4, background: "var(--team-soft)", borderRadius: 12, height: 48, boxSizing: "border-box", alignItems: "center", width: "100%" }}>
      {options.map((o) => {
        const on = o === value;
        return (
          <button
            key={o}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o)}
            style={{ flex: 1, height: 40, border: 0, borderRadius: 9, background: on ? "var(--team-surface)" : "transparent", boxShadow: on ? "0 1px 4px rgba(0,0,0,.12)" : "none", color: on ? "var(--team-text)" : "var(--team-muted)", fontFamily: "inherit", fontSize: 13, fontWeight: on ? 700 : 500, cursor: "pointer" }}
          >
            {o}
          </button>
        );
      })}
    </div>
  );
}

function StatusDropdown({ id, value, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  return (
    <div
      ref={ref}
      style={{ position: "relative" }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.preventDefault(); // evita cerrar el modal
          setOpen(false);
        }
      }}
    >
      <button
        type="button"
        id={id}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        style={{ width: "100%", minHeight: 48, padding: "0 16px", display: "flex", alignItems: "center", justifyContent: "space-between", background: "var(--team-surface)", border: `${open ? 2 : 1}px solid ${open ? "#F25C1F" : "var(--team-border)"}`, borderRadius: 12, cursor: "pointer", fontFamily: "inherit", outline: "none", boxSizing: "border-box" }}
      >
        <Badge status={value} />
        <span aria-hidden="true" style={{ color: "var(--team-muted)", fontSize: 14 }}>▾</span>
      </button>
      {open && (
        <ul role="listbox" aria-labelledby={id} style={{ position: "absolute", zIndex: 5, left: 0, right: 0, top: "calc(100% + 6px)", margin: 0, padding: 8, listStyle: "none", background: "var(--team-surface)", border: "1px solid var(--team-border)", borderRadius: 14, boxShadow: "0 12px 32px rgba(0,0,0,.16)", display: "flex", flexDirection: "column", gap: 4 }}>
          {Object.keys(STATUS).map((key) => (
            <li key={key} role="option" aria-selected={key === value}>
              <button
                type="button"
                onClick={() => { onChange(key); setOpen(false); }}
                style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 10px", border: 0, borderRadius: 9, background: key === value ? "var(--team-soft)" : "transparent", cursor: "pointer", fontFamily: "inherit" }}
              >
                <Badge status={key} />
                {key === value && <span aria-hidden="true" style={{ color: "#F25C1F", fontWeight: 800 }}>✓</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Modal({ titleId, title, subtitle, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !e.defaultPrevented && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      style={{ position: "fixed", inset: 0, zIndex: 50, background: "rgba(17,17,17,.5)", display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "48px 16px", overflowY: "auto" }}
    >
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} style={{ width: "100%", maxWidth: 560, boxSizing: "border-box", background: "var(--team-surface)", color: "var(--team-text)", border: "1px solid var(--team-border)", borderRadius: 24, padding: 32, boxShadow: "0 24px 64px rgba(0,0,0,.25)", display: "flex", flexDirection: "column", gap: 20 }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
          <div>
            <h2 id={titleId} style={{ margin: 0, fontSize: 24, fontWeight: 800, color: "var(--team-text)" }}>{title}</h2>
            <p style={{ margin: "6px 0 0", fontSize: 13, color: "var(--team-muted)" }}>{subtitle}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" style={{ flex: "none", width: 36, height: 36, borderRadius: "50%", border: 0, background: "var(--team-soft)", fontSize: 22, lineHeight: 1, cursor: "pointer", color: "var(--team-text)" }}>×</button>
        </header>
        {children}
      </div>
    </div>
  );
}

/* Modal: nueva / editar tarea */

function TaskModal({ initial, session, onSave, onDelete, onClose }) {
  const editing = Boolean(initial);
  const id = useId();
  const [f, setF] = useState({
    pm: initial?.pm ?? "",
    description: initial?.description ?? "",
    status: initial?.status ?? "iniciado",
    dueDate: initial?.dueDate ?? session.date,
    area: initial?.area ?? "",
    controlDate: initial?.controlDate ?? session.date,
    jornada: initial?.jornada ?? session.jornada,
  });
  const [errors, setErrors] = useState({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    const next = {};
    if (!f.pm.trim()) next.pm = "Escribe el nombre del Project Manager.";
    if (!f.description.trim()) next.description = "Describe la actividad realizada o en proceso.";
    if (!f.dueDate) next.dueDate = "Elige la fecha de entrega.";
    if (!f.area.trim()) next.area = "Escribe el área que realizó la actividad.";
    if (!f.controlDate) next.controlDate = "Elige la fecha del control.";
    setErrors(next);
    if (Object.keys(next).length) return;
    onSave({ ...f, pm: f.pm.trim(), description: f.description.trim(), area: f.area.trim() });
  };

  return (
    <Modal
      titleId={`${id}-title`}
      title={editing ? "Editar tarea" : "Nueva tarea"}
      subtitle={editing ? "Actualiza el status cuando la actividad avance o se complete." : "Registra una actividad del equipo para el reporte del día."}
      onClose={onClose}
    >
      <form onSubmit={submit} noValidate style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <Field label="Nombre del Project Manager" htmlFor={`${id}-pm`} error={errors.pm}>
          <TextInput id={`${id}-pm`} value={f.pm} onChange={set("pm")} invalid={!!errors.pm} placeholder="Ej. Yahir" autoFocus />
        </Field>

        <Field label="Descripción" htmlFor={`${id}-desc`} error={errors.description}>
          <TextInput multiline id={`${id}-desc`} value={f.description} onChange={set("description")} invalid={!!errors.description} placeholder="Describe la actividad realizada o en proceso…" />
        </Field>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
          <Field label="Status" htmlFor={`${id}-st`}>
            <StatusDropdown id={`${id}-st`} value={f.status} onChange={(status) => setF((s) => ({ ...s, status }))} />
          </Field>
          <Field label="Fecha de entrega" htmlFor={`${id}-due`} error={errors.dueDate} help="Cuándo debe quedar lista esta actividad.">
            <TextInput id={`${id}-due`} type="date" value={f.dueDate} onChange={set("dueDate")} invalid={!!errors.dueDate} />
          </Field>
        </div>

        <Field label="Área" htmlFor={`${id}-area`} error={errors.area} help="Respuesta abierta: escribe el área o equipo que realizó la actividad.">
          <TextInput id={`${id}-area`} value={f.area} onChange={set("area")} invalid={!!errors.area} placeholder="Ej. Automatización" maxLength={60} />
        </Field>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
          <Field label="Fecha del control" htmlFor={`${id}-ctl`} error={errors.controlDate} help="Día de la jornada en que se registra.">
            <TextInput id={`${id}-ctl`} type="date" value={f.controlDate} onChange={set("controlDate")} invalid={!!errors.controlDate} />
          </Field>
          <Field label="Jornada" help="Matutina o vespertina.">
            <Segmented label="Jornada" value={f.jornada} onChange={(jornada) => setF((s) => ({ ...s, jornada }))} options={JORNADAS} />
          </Field>
        </div>

        {confirmDelete && (
          <div role="alertdialog" aria-label="Confirmar eliminación" style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "space-between", alignItems: "center", padding: "14px 16px", background: "var(--team-danger-soft)", border: "1px solid var(--team-danger-border)", borderRadius: 14 }}>
            <p style={{ margin: 0, fontWeight: 600, color: "var(--team-danger)", fontSize: 14 }}>¿Eliminar esta tarea del reporte?</p>
            <div style={{ display: "flex", gap: 8 }}>
              <Btn style={{ height: 38 }} onClick={() => setConfirmDelete(false)}>Conservar</Btn>
              <Btn variant="danger" style={{ height: 38 }} onClick={() => onDelete(initial.id)}>Eliminar tarea</Btn>
            </div>
          </div>
        )}

        <footer style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          {editing ? (
            <button type="button" onClick={() => setConfirmDelete(true)} style={{ border: 0, background: "none", padding: "8px 0", color: "#C0392B", fontFamily: "inherit", fontSize: 14, fontWeight: 700, cursor: "pointer" }}>Eliminar tarea</button>
          ) : <span />}
          <div style={{ display: "flex", gap: 12, marginLeft: "auto" }}>
            <Btn onClick={onClose}>Cancelar</Btn>
            <Btn variant="primary" type="submit">{editing ? "Guardar cambios" : "Guardar tarea"}</Btn>
          </div>
        </footer>
      </form>
    </Modal>
  );
}

/* Página */

export default function ControlInternoPage() {
  const [state, setState] = useState(null); // null = cargando
  const [modal, setModal] = useState(null); // { type: 'new' | 'edit', id? }
  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setState(loadState() ?? seedState());
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (state) saveState(state);
  }, [state]);
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const flash = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3000);
  }, []);
  const closeModal = useCallback(() => setModal(null), []);

  const session = state?.session ?? { date: todayISO(), jornada: "Matutina" };
  const tasks = useMemo(
    () =>
      (state?.tasks ?? [])
        .filter((t) => t.controlDate === session.date && t.jornada === session.jornada)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [state, session.date, session.jornada]
  );
  const editing = modal?.type === "edit" ? state?.tasks.find((t) => t.id === modal.id) : null;

  /* ——— Acciones (conectar con tu API) ——— */
  const saveTask = (data) => {
    setState((s) => {
      const nextTasks = editing
        ? s.tasks.map((t) => (t.id === editing.id ? { ...t, ...data } : t))
        : [...s.tasks, { id: uid(), ...data, createdAt: new Date().toISOString() }];
      // Muestra el control al que pertenece la tarea guardada.
      return { tasks: nextTasks, session: { date: data.controlDate, jornada: data.jornada } };
    });
    flash(editing ? "Cambios guardados" : "Tarea agregada al reporte");
    setModal(null);
  };

  const removeTask = (id) => {
    setState((s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== id) }));
    flash("Tarea eliminada");
    setModal(null);
  };

  const setSession = (patch) => setState((s) => ({ ...s, session: { ...s.session, ...patch } }));

  const gridCols = "220px minmax(240px, 1fr) 140px 150px 170px 80px";

  return (
    <main className="team-activity-control" style={{ minHeight: "100vh", boxSizing: "border-box", background: "var(--team-page)", color: "var(--team-text)", padding: "40px 24px 64px", fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', fontSize: 14, lineHeight: 1.5 }}>
      <div style={{ maxWidth: 1360, margin: "0 auto", display: "flex", flexDirection: "column", gap: 32 }}>
        <header style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <p style={{ margin: 0, fontSize: 11, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "#F25C1F" }}>Automatización Solución · Control interno</p>
          <h1 style={{ margin: 0, fontSize: "clamp(28px, 4vw, 36px)", fontWeight: 800, lineHeight: 1.15, letterSpacing: "-0.01em" }}>Control de actividades del equipo</h1>
          <p style={{ margin: 0, color: "var(--team-muted)", maxWidth: 760 }}>Registra lo que hizo cada integrante, actualiza su status durante la jornada y exporta el reporte para tu supervisor.</p>
        </header>

        <section aria-label="Bitácora" style={{ background: "var(--team-surface)", color: "var(--team-text)", border: "1px solid var(--team-border)", borderRadius: 24, padding: 32, boxShadow: "0 6px 24px rgba(0,0,0,.06)", display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 20, justifyContent: "space-between", alignItems: "flex-end" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span aria-hidden="true" style={{ width: 32, height: 32, borderRadius: 9, background: "#F25C1F", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 3 }}>
                  <i style={{ width: 4, height: 14, borderRadius: 2, background: "#fff" }} />
                  <i style={{ width: 4, height: 10, borderRadius: 2, background: "#fff" }} />
                  <i style={{ width: 4, height: 12, borderRadius: 2, background: "#fff" }} />
                </span>
                <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "#F25C1F" }}>Bitácora diaria · {fmtDate(session.date)}</span>
              </div>
              <h2 style={{ margin: 0, fontSize: 28, fontWeight: 800 }}>Reporte de actividades del equipo</h2>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
              <Btn disabled={!tasks.length} onClick={() => exportWord(session, tasks)}>Exportar a Word</Btn>
              <Btn disabled={!tasks.length} onClick={() => exportPdf(session, tasks)}>Exportar a PDF</Btn>
              <Btn variant="primary" onClick={() => setModal({ type: "new" })}>Añadir tarea</Btn>
            </div>
          </div>

          {/* Control de la jornada */}
          <div role="group" aria-label="Control de la jornada" style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "flex-end", padding: "16px 20px", background: "var(--team-soft)", border: "1px solid var(--team-border)", borderRadius: 16 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <label htmlFor="ctl-date" style={{ fontSize: 12, fontWeight: 700 }}>Fecha del control</label>
              <div style={{ width: 180 }}>
                <TextInput id="ctl-date" type="date" value={session.date} onChange={(e) => e.target.value && setSession({ date: e.target.value })} />
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 700 }}>Jornada</span>
              <div style={{ width: 240 }}>
                <Segmented label="Jornada" value={session.jornada} onChange={(jornada) => setSession({ jornada })} options={JORNADAS} />
              </div>
            </div>
            <p style={{ margin: 0, paddingBottom: 12, fontSize: 13, color: "var(--team-muted)" }} aria-live="polite">
              {tasks.length} {tasks.length === 1 ? "actividad" : "actividades"} en este control
            </p>
          </div>

          {/* Tabla */}
          <div style={{ overflowX: "auto" }}>
            <div role="table" aria-label="Actividades del control" style={{ minWidth: 1000, display: "flex", flexDirection: "column" }}>
              <div role="row" style={{ display: "grid", gridTemplateColumns: gridCols, gap: 24, alignItems: "center", height: 40, padding: "0 16px", background: "var(--team-soft)", borderRadius: 12 }}>
                {["Project Manager", "Descripción", "Status", "Fecha de entrega", "Área", "Acciones"].map((h) => (
                  <span key={h} role="columnheader" style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--team-muted)" }}>{h}</span>
                ))}
              </div>

              {state === null ? (
                <p style={{ margin: 0, padding: "48px 16px", textAlign: "center", color: "var(--team-muted)" }}>Cargando actividades…</p>
              ) : tasks.length === 0 ? (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, padding: "48px 16px", textAlign: "center" }}>
                  <h3 style={{ margin: 0, fontSize: 18 }}>Aún no hay actividades en este control</h3>
                  <p style={{ margin: "0 0 8px", color: "var(--team-muted)" }}>Agrega la primera actividad de la jornada {session.jornada.toLowerCase()} del {fmtDate(session.date)}.</p>
                  <Btn variant="primary" onClick={() => setModal({ type: "new" })}>Añadir tarea</Btn>
                </div>
              ) : (
                tasks.map((t, i) => (
                  <div key={t.id} role="row" style={{ display: "grid", gridTemplateColumns: gridCols, gap: 24, alignItems: "center", minHeight: 68, padding: "10px 16px", borderBottom: i < tasks.length - 1 ? "1px solid var(--team-border)" : "none" }}>
                    <div role="cell" style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                      <span aria-hidden="true" style={{ flex: "none", width: 32, height: 32, borderRadius: "50%", background: "#1D5CFF", color: "#FFFFFF", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700 }}>{t.pm.charAt(0).toUpperCase()}</span>
                      <strong style={{ fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.pm}</strong>
                    </div>
                    <span role="cell" style={{ color: "var(--team-text)", lineHeight: 1.45 }}>{t.description}</span>
                    <div role="cell"><Badge status={t.status} /></div>
                    <span role="cell" style={{ fontWeight: 500 }}>{fmtDate(t.dueDate)}</span>
                    <span role="cell" style={{ fontWeight: 500 }}>{t.area}</span>
                    <div role="cell"><Btn variant="soft" onClick={() => setModal({ type: "edit", id: t.id })} aria-label={`Editar tarea de ${t.pm}`}>Editar</Btn></div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      </div>

      {modal?.type === "new" && <TaskModal session={session} onSave={saveTask} onClose={closeModal} />}
      {modal?.type === "edit" && editing && <TaskModal key={editing.id} initial={editing} session={session} onSave={saveTask} onDelete={removeTask} onClose={closeModal} />}

      {toast && (
        <div role="status" style={{ position: "fixed", left: "50%", bottom: 28, transform: "translateX(-50%)", zIndex: 60, background: "#111111", color: "#FFFFFF", padding: "12px 20px", borderRadius: 12, fontWeight: 600, boxShadow: "0 8px 24px rgba(0,0,0,.25)" }}>{toast}</div>
      )}
    </main>
  );
}