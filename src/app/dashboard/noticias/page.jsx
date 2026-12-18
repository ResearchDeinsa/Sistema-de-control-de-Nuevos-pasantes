"use client";


import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";


const CURRENT_USER = "Yahir"; // Usuario autenticado simulado

const STATUS = {
  pending: { label: "Pendiente de publicar", cls: "is-pending" },
  published: { label: "Publicada en landing", cls: "is-published" },
};

const DEFAULT_CATEGORIES = [
  "Comunicados",
  "Recursos Humanos",
  "Finanzas",
  "Operaciones",
  "Capacitación",
  "Eventos",
];

const LIMITS = { image: 10 * 1024 * 1024, pdf: 20 * 1024 * 1024 };
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

/*  Utilidades  */

const uid = () => `n_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

const formatDate = (iso) => {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-");
  return `${d} ${MONTHS[Number(m) - 1]} ${y}`;
};

const formatSize = (bytes = 0) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const formatStamp = (iso) =>
  iso
    ? new Date(iso).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" })
    : "";

const todayISO = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const byDate = (dir) => (a, b) => {
  const diff = a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);
  return dir === "asc" ? diff : -diff;
};

const normalize = (s) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

function validateFile(kind, file) {
  if (kind === "image") {
    if (!IMAGE_TYPES.includes(file.type)) return "Usa una imagen JPG, PNG o WebP.";
    if (file.size > LIMITS.image) return "La imagen pesa más de 10 MB.";
  } else {
    const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
    if (!isPdf) return "El documento debe ser un PDF.";
    if (file.size > LIMITS.pdf) return "El PDF pesa más de 20 MB.";
  }
  return null;
}

/**
 * Subida de archivos (simulada).
 * Para poder subir archivos y guardarlos en la base de datos, sustituir esta funcion para poner la url + el metodo

 */
function uploadFile(file, onProgress) {
  return new Promise((resolve) => {
    let p = 0;
    const timer = setInterval(() => {
      p = Math.min(100, p + 12 + Math.random() * 16);
      onProgress(Math.round(p));
      if (p >= 100) {
        clearInterval(timer);
        resolve({});
      }
    }, 140);
  });
}

/* Datos de ejemplo  */

const PALETTES = {
  A: ["#FFD9C2", "#FFF3E8", "#F9A57A", "#F25C1F"],
  B: ["#CFE0FF", "#EAF1FF", "#8FB2FF", "#1D5CFF"],
  C: ["#C9F2E0", "#ECFBF4", "#7FD6B2", "#0E9F6E"],
  D: ["#F5E6C8", "#FFF8E8", "#E5C27A", "#B7852B"],
  E: ["#E5DAF7", "#F5F0FD", "#B9A2EA", "#6D4AC4"],
  F: ["#E9E4DA", "#F7F4EE", "#CFC7B8", "#9A927F"],
};

function coverDataUrl(key) {
  const [bg, sun, h1, h2] = PALETTES[key];
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 180" preserveAspectRatio="xMidYMid slice">` +
    `<rect width="440" height="180" fill="${bg}"/><circle cx="330" cy="58" r="35" fill="${sun}"/>` +
    `<ellipse cx="90" cy="190" rx="200" ry="95" fill="${h1}"/><ellipse cx="350" cy="205" rx="210" ry="95" fill="${h2}"/></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** PDF mínimo válido para los datos de ejemplo. */
function demoPdfBlob(title) {
  const text = title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[()\\]/g, " ").slice(0, 60);
  const stream = `BT /F1 18 Tf 50 740 Td (${text}) Tj ET`;
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [];
  objs.forEach((o, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([pdf], { type: "application/pdf" });
}

function buildSeed() {
  const rows = [
    ["Apertura de nueva sucursal en Hermosillo con servicio ampliado", "Se inaugura la sucursal norte con horario extendido y atención personalizada para clientes.", "2026-12-15", "A", "pending", "Operaciones", "apertura-sucursal-hermosillo"],
    ["Resultados del cierre anual 2026 y metas para el próximo año", "Resumen de indicadores, logros por área y objetivos estratégicos que guiarán el 2027.", "2026-12-12", "B", "published", "Finanzas", "cierre-anual-2026"],
    ["Convocatoria a capacitación de seguridad industrial para todo el personal", "Se abren sesiones durante enero con registro previo y constancia al concluir el curso.", "2026-12-05", "C", "published", "Capacitación", "capacitacion-seguridad"],
    ["Nuevo calendario de días festivos y periodos vacacionales 2027", "Consulta las fechas oficiales aprobadas y los lineamientos para solicitar permisos.", "2026-11-28", "D", "published", "Recursos Humanos", "calendario-2027"],
    ["Reconocimiento al equipo de automatización por proyectos del año", "La dirección destaca los resultados de los proyectos internos entregados en tiempo y forma.", "2026-11-14", "E", "published", "Eventos", "reconocimiento-equipo"],
    ["Comunicado sobre mantenimiento programado de los sistemas internos", "Habrá ventanas de mantenimiento durante noviembre; se recomienda guardar el trabajo.", "2026-11-02", "F", "published", "Comunicados", "mantenimiento-sistemas"],
  ];
  return rows.map(([title, description, date, pal, status, category, slug], i) => {
    const imgUrl = coverDataUrl(pal);
    const pdf = demoPdfBlob(title);
    return {
      id: `seed_${i}`,
      title,
      description,
      date,
      status,
      category,
      uploadedBy: CURRENT_USER,
      createdAt: `${date}T10:${String(10 + i * 7).padStart(2, "0")}:00`,
      image: { name: `${slug}.svg`, size: imgUrl.length, type: "image/svg+xml", url: imgUrl },
      pdf: { name: `${slug}.pdf`, size: pdf.size, type: "application/pdf", url: URL.createObjectURL(pdf) },
    };
  });
}

/*Íconos  */

const Svg = ({ children, size = 16, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    {children}
  </svg>
);
const CalendarIcon = () => (<Svg size={14}><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></Svg>);
const SearchIcon = () => (<Svg size={18}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Svg>);
const UploadIcon = () => (<Svg size={20}><path d="M12 16V5m0 0-4 4m4-4 4 4M5 19h14" /></Svg>);
const CloseIcon = () => (<Svg size={18}><path d="M6 6l12 12M18 6 6 18" /></Svg>);
const ChevronIcon = () => (<Svg size={16}><path d="m6 9 6 6 6-6" /></Svg>);
const CheckIcon = () => (<Svg size={16}><path d="m5 12.5 4.5 4.5L19 7.5" /></Svg>);

/*  Componentes base  */

function StatusBadge({ status }) {
  const s = STATUS[status] ?? STATUS.pending;
  return (
    <span className={`nw-badge ${s.cls}`}>
      <i aria-hidden="true" />
      {s.label}
    </span>
  );
}

function Modal({ title, subtitle, onClose, wide, children, labelledBy }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && !e.defaultPrevented) onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="nw-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`nw-modal ${wide ? "is-wide" : ""}`} role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
        {(title || subtitle) && (
          <header className="nw-modal-head">
            <div>
              <h2 id={labelledBy}>{title}</h2>
              {subtitle && <p>{subtitle}</p>}
            </div>
            <button type="button" className="nw-icon-btn" onClick={onClose} aria-label="Cerrar">
              <CloseIcon />
            </button>
          </header>
        )}
        {children}
      </div>
    </div>
  );
}

/** Dropdown accesible para el estado de la noticia. */
function StatusDropdown({ value, onChange, id }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const onKeyDown = (e) => {
    if (e.key === "Escape" && open) {
      e.preventDefault(); 
      setOpen(false);
    }
  };

  return (
    <div className="nw-dropdown" ref={ref} onKeyDown={onKeyDown}>
      <button
        type="button"
        id={id}
        className={`nw-input nw-dropdown-btn ${open ? "is-open" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <StatusBadge status={value} />
        <ChevronIcon />
      </button>
      {open && (
        <ul className="nw-menu" role="listbox" aria-labelledby={id}>
          {Object.keys(STATUS).map((key) => (
            <li key={key} role="option" aria-selected={key === value}>
              <button
                type="button"
                className={key === value ? "is-selected" : ""}
                onClick={() => {
                  onChange(key);
                  setOpen(false);
                }}
              >
                <StatusBadge status={key} />
                {key === value && <CheckIcon />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Zona de carga (clic o arrastrar) y fila de archivo cargado. */
function FileField({ kind, label, file, error, onPick, onRemove }) {
  const inputRef = useRef(null);
  const [drag, setDrag] = useState(false);
  const isImage = kind === "image";

  const handleFiles = (files) => files?.[0] && onPick(files[0]);

  return (
    <div className="nw-field">
      <span className="nw-label">
        {label} <em>Obligatorio</em>
      </span>

      {file ? (
        <div className="nw-file-row">
          {isImage ? (
            <img src={file.url} alt="" className="nw-file-thumb" />
          ) : (
            <span className="nw-file-icon is-pdf">PDF</span>
          )}
          <div className="nw-file-info">
            <strong title={file.name}>{file.name}</strong>
            {file.status === "uploading" ? (
              <>
                <span className="is-progress">Subiendo… {file.progress} %</span>
                <div className="nw-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={file.progress}>
                  <div style={{ width: `${file.progress}%` }} />
                </div>
              </>
            ) : file.status === "error" ? (
              <span className="is-error">No se pudo subir. Quítalo e inténtalo de nuevo.</span>
            ) : (
              <span className="is-ok">
                {formatSize(file.size)} · Carga completa
              </span>
            )}
          </div>
          <button type="button" className="nw-icon-btn" onClick={onRemove} aria-label={`Quitar ${label.toLowerCase()}`}>
            <CloseIcon />
          </button>
        </div>
      ) : (
        <button
          type="button"
          className={`nw-drop ${drag ? "is-drag" : ""} ${error ? "has-error" : ""}`}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            handleFiles(e.dataTransfer.files);
          }}
        >
          <span className="nw-drop-icon">
            <UploadIcon />
          </span>
          <strong>{isImage ? "Arrastra la imagen aquí" : "Arrastra el PDF aquí"}</strong>
          <span>o haz clic para seleccionar</span>
          <small>{isImage ? "JPG, PNG o WebP · Máx. 10 MB" : "PDF · Máx. 20 MB"}</small>
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        hidden
        accept={isImage ? IMAGE_TYPES.join(",") : "application/pdf,.pdf"}
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />
      {error && <p className="nw-error" role="alert">{error}</p>}
    </div>
  );
}

/* Modal: crear / editar */

function NewsFormModal({ initial, categories, onSave, onDelete, onClose }) {
  const editing = Boolean(initial);
  const uid0 = useId();
  const [form, setForm] = useState({
    title: initial?.title ?? "",
    date: initial?.date ?? todayISO(),
    description: initial?.description ?? "",
    category: initial?.category ?? "",
    status: initial?.status ?? "pending",
  });
  const [image, setImage] = useState(initial?.image ? { ...initial.image, status: "done", progress: 100 } : null);
  const [pdf, setPdf] = useState(initial?.pdf ? { ...initial.pdf, status: "done", progress: 100 } : null);
  const [errors, setErrors] = useState({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  const tokens = useRef({ image: 0, pdf: 0 });
  const created = useRef(new Set()); 
  const committed = useRef(false);

 
  useEffect(
    () => () => {
      if (!committed.current) created.current.forEach((u) => URL.revokeObjectURL(u));
    },
    []
  );

  const setters = { image: setImage, pdf: setPdf };
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const dropFile = (kind, current) => {
    tokens.current[kind] += 1; // cancela cualquier subida en curso
    if (current?.url && created.current.has(current.url)) {
      URL.revokeObjectURL(current.url);
      created.current.delete(current.url);
    }
  };

  const pick = (kind, file) => {
    const problem = validateFile(kind, file);
    if (problem) return setErrors((e) => ({ ...e, [kind]: problem }));
    setErrors((e) => ({ ...e, [kind]: undefined }));

    const current = kind === "image" ? image : pdf;
    dropFile(kind, current);

    const token = ++tokens.current[kind];
    const url = URL.createObjectURL(file);
    created.current.add(url);
    const setFile = setters[kind];
    const alive = () => tokens.current[kind] === token;

    setFile({ name: file.name, size: file.size, type: file.type || "application/pdf", url, progress: 0, status: "uploading" });
    uploadFile(file, (p) => alive() && setFile((s) => s && { ...s, progress: p }))
      .then((res) => alive() && setFile((s) => s && { ...s, status: "done", progress: 100, ...(res?.url ? { url: res.url } : {}) }))
      .catch(() => alive() && setFile((s) => s && { ...s, status: "error" }));
  };

  const remove = (kind) => {
    dropFile(kind, kind === "image" ? image : pdf);
    setters[kind](null);
  };

  const submit = (e) => {
    e.preventDefault();
    const next = {};
    if (!form.title.trim()) next.title = "Escribe el título de la noticia.";
    if (!form.date) next.date = "Elige la fecha de la noticia.";
    if (!image) next.image = "Sube la imagen de la noticia.";
    if (!pdf) next.pdf = "Sube el documento PDF.";
    if ([image, pdf].some((f) => f?.status === "uploading")) next.form = "Espera a que terminen de subir los archivos.";
    if ([image, pdf].some((f) => f?.status === "error")) next.form = "Hay un archivo con error. Quítalo y súbelo de nuevo.";
    setErrors(next);
    if (Object.keys(next).length) return;

    committed.current = true;
    const strip = ({ name, size, type, url }) => ({ name, size, type, url });
    onSave({
      title: form.title.trim(),
      date: form.date,
      description: form.description.trim(),
      category: form.category.trim(),
      status: form.status,
      image: strip(image),
      pdf: strip(pdf),
    });
  };

  return (
    <Modal
      title={editing ? "Editar noticia" : "Subir noticia"}
      subtitle={editing ? "Actualiza los datos, el estado o los archivos de la noticia." : "Sube la información que recibes por WhatsApp en un solo lugar."}
      onClose={onClose}
      labelledBy={`${uid0}-title`}
    >
      <form className="nw-form" onSubmit={submit} noValidate>
        <div className="nw-field">
          <label className="nw-label" htmlFor={`${uid0}-t`}>Título de la noticia</label>
          <input id={`${uid0}-t`} className={`nw-input ${errors.title ? "has-error" : ""}`} value={form.title} onChange={set("title")} placeholder="Ej. Apertura de nueva sucursal" autoFocus />
          {errors.title && <p className="nw-error" role="alert">{errors.title}</p>}
        </div>

        <div className="nw-row">
          <div className="nw-field">
            <label className="nw-label" htmlFor={`${uid0}-d`}>Fecha de la noticia</label>
            <input id={`${uid0}-d`} type="date" className={`nw-input ${errors.date ? "has-error" : ""}`} value={form.date} onChange={set("date")} />
            {errors.date ? <p className="nw-error" role="alert">{errors.date}</p> : <p className="nw-help">Ordena el historial de la más reciente a la más antigua.</p>}
          </div>
          <div className="nw-field">
            <label className="nw-label" htmlFor={`${uid0}-c`}>Categoría <em>Opcional</em></label>
            <input id={`${uid0}-c`} className="nw-input" list={`${uid0}-cats`} value={form.category} onChange={set("category")} placeholder="Elige o escribe una" maxLength={30} />
            <datalist id={`${uid0}-cats`}>
              {categories.map((c) => <option key={c} value={c} />)}
            </datalist>
            <p className="nw-help">Se muestra en la card de la noticia.</p>
          </div>
        </div>

        {editing && (
          <div className="nw-field">
            <label className="nw-label" htmlFor={`${uid0}-s`}>Estado</label>
            <StatusDropdown id={`${uid0}-s`} value={form.status} onChange={(status) => setForm((f) => ({ ...f, status }))} />
          </div>
        )}

        <div className="nw-field">
          <label className="nw-label" htmlFor={`${uid0}-x`}>Descripción corta <em>Opcional</em></label>
          <textarea id={`${uid0}-x`} className="nw-input" rows={3} value={form.description} onChange={set("description")} placeholder="Resume de qué trata la noticia…" maxLength={240} />
        </div>

        <div className={`nw-files ${image || pdf ? "is-stacked" : ""}`}>
          <FileField kind="image" label="Imagen" file={image} error={errors.image} onPick={(f) => pick("image", f)} onRemove={() => remove("image")} />
          <FileField kind="pdf" label="Documento PDF" file={pdf} error={errors.pdf} onPick={(f) => pick("pdf", f)} onRemove={() => remove("pdf")} />
        </div>

        {errors.form && <p className="nw-error" role="alert">{errors.form}</p>}

        {confirmDelete && (
          <div className="nw-confirm" role="alertdialog" aria-label="Confirmar eliminación">
            <p>¿Eliminar esta noticia? También se quitarán la imagen y el PDF.</p>
            <div>
              <button type="button" className="nw-btn is-secondary" onClick={() => setConfirmDelete(false)}>Conservar</button>
              <button type="button" className="nw-btn is-danger" onClick={() => onDelete(initial.id)}>Eliminar noticia</button>
            </div>
          </div>
        )}

        <footer className="nw-modal-foot">
          {editing ? (
            <button type="button" className="nw-link-danger" onClick={() => setConfirmDelete(true)}>Eliminar noticia</button>
          ) : <span />}
          <div>
            <button type="button" className="nw-btn is-secondary" onClick={onClose}>Cancelar</button>
            <button type="submit" className="nw-btn is-primary">{editing ? "Guardar cambios" : "Guardar noticia"}</button>
          </div>
        </footer>
      </form>
    </Modal>
  );
}

/*  Modal: detalle  */

function NewsDetailModal({ item, tag, onClose, onEdit, onToggleStatus }) {
  const titleId = useId();
  const published = item.status === "published";
  return (
    <Modal onClose={onClose} wide labelledBy={titleId}>
      <div className="nw-detail-top">
        <div className="nw-detail-meta">
          <span className="nw-date"><CalendarIcon />{formatDate(item.date)}</span>
          <StatusBadge status={item.status} />
          {item.category && <span className="nw-chip">{item.category}</span>}
          {tag && <span className="nw-muted">Noticia {tag.toLowerCase()}</span>}
        </div>
        <button type="button" className="nw-icon-btn" onClick={onClose} aria-label="Cerrar"><CloseIcon /></button>
      </div>

      <div className="nw-detail">
        <figure className="nw-detail-img">
          <img src={item.image.url} alt={`Imagen de la noticia: ${item.title}`} />
          <figcaption>Vista previa de la imagen adjunta</figcaption>
        </figure>

        <div className="nw-detail-info">
          <h2 id={titleId}>{item.title}</h2>
          {item.description && <p className="nw-detail-desc">{item.description}</p>}
          <hr />
          <h3>Archivos adjuntos</h3>

          <div className="nw-attach">
            <div className="nw-attach-head">
              <img src={item.image.url} alt="" className="nw-file-thumb" />
              <div><strong title={item.image.name}>{item.image.name}</strong><span>Imagen · {formatSize(item.image.size)}</span></div>
            </div>
            <div className="nw-attach-actions">
              <a className="nw-btn is-soft" href={item.image.url} target="_blank" rel="noopener noreferrer">Ver imagen</a>
              <a className="nw-btn is-soft" href={item.image.url} download={item.image.name}>Descargar</a>
            </div>
          </div>

          <div className="nw-attach">
            <div className="nw-attach-head">
              <span className="nw-file-icon is-pdf">PDF</span>
              <div><strong title={item.pdf.name}>{item.pdf.name}</strong><span>PDF · {formatSize(item.pdf.size)}</span></div>
            </div>
            <div className="nw-attach-actions">
              <a className="nw-btn is-soft" href={item.pdf.url} target="_blank" rel="noopener noreferrer">Abrir PDF</a>
              <a className="nw-btn is-soft" href={item.pdf.url} download={item.pdf.name}>Descargar</a>
            </div>
          </div>
        </div>
      </div>

      <footer className="nw-detail-foot">
        <span className="nw-muted">Subido por {item.uploadedBy} · {formatStamp(item.createdAt)}</span>
        <div>
          <button type="button" className="nw-btn is-secondary" onClick={onEdit}>Editar noticia</button>
          <button type="button" className={`nw-btn ${published ? "is-secondary" : "is-primary"}`} onClick={onToggleStatus}>
            {published ? "Volver a pendiente de publicar" : "Marcar como publicada en landing"}
          </button>
        </div>
      </footer>
    </Modal>
  );
}

/*  Card  */

function NewsCard({ item, tag, onOpen }) {
  return (
    <article
      className="nw-card"
      tabIndex={0}
      role="button"
      aria-label={`Ver detalle: ${item.title}`}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
    >
      <div className="nw-cover">
        <img src={item.image.url} alt="" loading="lazy" />
        {tag && <span className="nw-order-tag">{tag}</span>}
        {item.category && <span className="nw-cat">{item.category}</span>}
      </div>
      <div className="nw-card-body">
        <div className="nw-meta">
          <span className="nw-date"><CalendarIcon />{formatDate(item.date)}</span>
          <StatusBadge status={item.status} />
        </div>
        <h3>{item.title}</h3>
        {item.description && <p>{item.description}</p>}
        <div className="nw-card-foot">
          <div className="nw-tags">
            <span className="nw-file-tag is-img">Imagen</span>
            <span className="nw-file-tag is-pdf">PDF</span>
          </div>
          <span className="nw-link">Ver detalle →</span>
        </div>
      </div>
    </article>
  );
}

/*  Página  */

export default function NoticiasPage() {
  const [news, setNews] = useState(null); // null = cargando
  const [sort, setSort] = useState("desc");
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [modal, setModal] = useState(null); // { type: 'new' | 'edit' | 'detail', id? }
  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setNews(buildSeed()); // Sustituir por la carga desde tu API
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const flash = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3200);
  }, []);
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const list = news ?? [];
  const newest = useMemo(() => [...list].sort(byDate("desc"))[0], [list]);
  const oldest = useMemo(() => [...list].sort(byDate("asc"))[0], [list]);
  const categories = useMemo(
    () => [...new Set([...DEFAULT_CATEGORIES, ...list.map((n) => n.category).filter(Boolean)])].sort((a, b) => a.localeCompare(b, "es")),
    [list]
  );
  const usedCategories = useMemo(() => [...new Set(list.map((n) => n.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es")), [list]);

  const visible = useMemo(() => {
    const q = normalize(query.trim());
    return list
      .filter((n) => (catFilter === "all" ? true : n.category === catFilter))
      .filter((n) => (statusFilter === "all" ? true : n.status === statusFilter))
      .filter((n) => !q || normalize(`${n.title} ${n.description} ${n.category}`).includes(q))
      .sort(byDate(sort));
  }, [list, query, catFilter, statusFilter, sort]);

  const tagFor = (n) => (list.length > 1 ? (n.id === newest?.id ? "Más reciente" : n.id === oldest?.id ? "Más antigua" : null) : null);
  const current = modal?.id ? list.find((n) => n.id === modal.id) : null;
  const filtersActive = query || catFilter !== "all" || statusFilter !== "all";

  /* ——— Acciones (conectar con tu API) ——— */
  const revokeIfBlob = (url, keep) => {
    if (url && url.startsWith("blob:") && url !== keep) URL.revokeObjectURL(url);
  };

  const saveNews = (data) => {
    if (modal?.type === "edit" && current) {
      revokeIfBlob(current.image.url, data.image.url);
      revokeIfBlob(current.pdf.url, data.pdf.url);
      setNews((l) => l.map((n) => (n.id === current.id ? { ...n, ...data } : n)));
      flash("Cambios guardados");
    } else {
      setNews((l) => [{ id: uid(), ...data, uploadedBy: CURRENT_USER, createdAt: new Date().toISOString() }, ...l]);
      flash("Noticia guardada en el historial");
    }
    setModal(null);
  };

  const removeNews = (id) => {
    const n = list.find((x) => x.id === id);
    if (n) {
      revokeIfBlob(n.image.url);
      revokeIfBlob(n.pdf.url);
    }
    setNews((l) => l.filter((x) => x.id !== id));
    setModal(null);
    flash("Noticia eliminada");
  };

  const toggleStatus = (id) => {
    const n = list.find((x) => x.id === id);
    if (!n) return;
    const next = n.status === "published" ? "pending" : "published";
    setNews((l) => l.map((x) => (x.id === id ? { ...x, status: next } : x)));
    flash(next === "published" ? "Marcada como publicada en landing" : "Marcada como pendiente de publicar");
  };

  const closeModal = useCallback(() => setModal(null), []);

  return (
    <main className="nw-root">
      <style>{CSS}</style>

      <div className="nw-wrap">
        <header className="nw-head">
          <p className="nw-eyebrow">Módulo de noticias</p>
          <h1>Historial de noticias</h1>
          <p>Centraliza en un solo canal las noticias que antes llegaban por WhatsApp: sube la imagen y el PDF una vez y consúltalos cuando los necesites. (Modulo de Prueba esperamos tu retroalimentacion de la plataforma)</p>
        </header>

        <section className="nw-stats" aria-label="Resumen">
          <div className="nw-stat"><span className="nw-stat-mark">#</span><div><small>Total de noticias</small><strong>{list.length}</strong></div></div>
          <div className="nw-stat"><span className="nw-stat-mark is-new">↑</span><div><small>Noticia más reciente</small><strong>{formatDate(newest?.date)}</strong></div></div>
          <div className="nw-stat"><span className="nw-stat-mark is-old">↓</span><div><small>Noticia más antigua</small><strong>{formatDate(oldest?.date)}</strong></div></div>
        </section>

        <section className="nw-toolbar" aria-label="Herramientas">
          <div className="nw-filters">
            <label className="nw-search">
              <SearchIcon />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por título…" aria-label="Buscar por título" />
            </label>

            <div className="nw-seg" role="group" aria-label="Ordenar por fecha">
              <button type="button" className={sort === "desc" ? "is-on" : ""} aria-pressed={sort === "desc"} onClick={() => setSort("desc")}>Más recientes</button>
              <button type="button" className={sort === "asc" ? "is-on" : ""} aria-pressed={sort === "asc"} onClick={() => setSort("asc")}>Más antiguas</button>
            </div>

            <select className="nw-select" value={catFilter} onChange={(e) => setCatFilter(e.target.value)} aria-label="Filtrar por categoría">
              <option value="all">Todas las categorías</option>
              {usedCategories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select className="nw-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filtrar por estado">
              <option value="all">Todos los estados</option>
              {Object.entries(STATUS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
            </select>

            <span className="nw-count" aria-live="polite">{visible.length} {visible.length === 1 ? "noticia" : "noticias"}</span>
          </div>
          <button type="button" className="nw-btn is-primary" onClick={() => setModal({ type: "new" })}>+ Subir noticia</button>
        </section>

        {news === null ? (
          <p className="nw-empty">Cargando noticias…</p>
        ) : visible.length ? (
          <section className="nw-grid" aria-label="Noticias">
            {visible.map((n) => (
              <NewsCard key={n.id} item={n} tag={tagFor(n)} onOpen={() => setModal({ type: "detail", id: n.id })} />
            ))}
          </section>
        ) : (
          <div className="nw-empty">
            {list.length === 0 ? (
              <>
                <h2>Aún no hay noticias</h2>
                <p>Sube la primera con la imagen y el PDF que te enviaron.</p>
                <button type="button" className="nw-btn is-primary" onClick={() => setModal({ type: "new" })}>+ Subir noticia</button>
              </>
            ) : (
              <>
                <h2>Ninguna noticia coincide</h2>
                <p>Prueba con otra palabra o quita los filtros.</p>
                {filtersActive && (
                  <button type="button" className="nw-btn is-secondary" onClick={() => { setQuery(""); setCatFilter("all"); setStatusFilter("all"); }}>Quitar filtros</button>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {modal?.type === "new" && (
        <NewsFormModal categories={categories} onSave={saveNews} onClose={closeModal} />
      )}
      {modal?.type === "edit" && current && (
        <NewsFormModal key={current.id} initial={current} categories={categories} onSave={saveNews} onDelete={removeNews} onClose={closeModal} />
      )}
      {modal?.type === "detail" && current && (
        <NewsDetailModal
          item={current}
          tag={tagFor(current)}
          onClose={closeModal}
          onEdit={() => setModal({ type: "edit", id: current.id })}
          onToggleStatus={() => toggleStatus(current.id)}
        />
      )}

      {toast && <div className="nw-toast" role="status">{toast}</div>}
    </main>
  );
}



const CSS = `
.nw-root{--bg:#FAF7F2;--soft:#F5F1EA;--white:#fff;--line:#E7E1D8;--ink:#111;--mute:#6B6B6B;--orange:#F25C1F;--orange-soft:#FFF3E8;
  min-height:100vh;background:var(--bg);color:var(--ink);padding:40px 24px 64px;
  font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-size:14px;line-height:1.5}
.platform-appearance-root[data-appearance-theme="dark"] .nw-root{--bg:#08090C;--soft:#15171C;--white:#111319;--line:#303640;--ink:#F3F4F6;--mute:#B8BEC9;--orange:#FF7447;--orange-soft:#2A1B15}
.platform-appearance-root[data-appearance-theme="light"] .nw-root{--bg:#F4F6F8;--soft:#EEF1F4;--white:#FFFFFF;--line:#DCE1E7;--ink:#171A20;--mute:#59616D;--orange:#D94D1E;--orange-soft:#FFF1E9}
.nw-root *,.nw-root *::before,.nw-root *::after{box-sizing:border-box}
.nw-root button,.nw-root input,.nw-root select,.nw-root textarea{font:inherit;color:inherit}
.nw-root :focus-visible{outline:2px solid var(--orange);outline-offset:2px}
.nw-wrap{max-width:1360px;margin:0 auto;display:flex;flex-direction:column;gap:28px}

.nw-head h1{margin:6px 0;font-size:clamp(28px,4vw,36px);font-weight:800;line-height:1.15;letter-spacing:-.01em}
.nw-head p{margin:0;color:var(--mute);max-width:760px}
.nw-head .nw-eyebrow{margin:0;color:var(--orange);font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase}

.nw-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}
.nw-stat{display:flex;align-items:center;gap:14px;background:var(--white);border:1px solid var(--line);border-radius:16px;padding:16px 20px}
.nw-stat small{display:block;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--mute)}
.nw-stat strong{font-size:22px;font-weight:800}
.nw-stat-mark{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:var(--soft);font-weight:800;font-size:16px}
.nw-stat-mark.is-new{background:#FFF1E0;color:#C2410C}.nw-stat-mark.is-old{background:#DBEAFE;color:#1E40AF}

.nw-toolbar{display:flex;flex-wrap:wrap;gap:16px;justify-content:space-between;align-items:center}
.nw-filters{display:flex;flex-wrap:wrap;gap:12px;align-items:center}
.nw-search{display:flex;align-items:center;gap:10px;width:300px;max-width:100%;height:44px;padding:0 14px;background:var(--white);border:1px solid var(--line);border-radius:12px;color:var(--mute)}
.nw-search input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:var(--ink)}
.nw-search:focus-within{border-color:var(--orange)}
.nw-seg{display:flex;gap:4px;padding:4px;background:var(--soft);border-radius:12px}
.nw-seg button{border:0;background:transparent;height:36px;padding:0 14px;border-radius:9px;font-weight:500;font-size:13px;color:var(--mute);cursor:pointer}
.nw-seg button.is-on{background:var(--white);color:var(--ink);font-weight:700;box-shadow:0 1px 4px rgba(0,0,0,.12)}
.nw-select{height:44px;padding:0 12px;background:var(--white);border:1px solid var(--line);border-radius:12px;font-size:13px;cursor:pointer}
.nw-count{font-size:13px;color:var(--mute)}

.nw-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:44px;padding:0 20px;border-radius:12px;border:1px solid transparent;font-weight:700;font-size:14px;cursor:pointer;text-decoration:none;white-space:nowrap;transition:background .15s,border-color .15s}
.nw-btn.is-primary{background:var(--orange);color:#fff}.nw-btn.is-primary:hover{background:#DC4F16}
.nw-btn.is-secondary{background:var(--white);border-color:var(--line);color:var(--ink)}.nw-btn.is-secondary:hover{background:var(--soft)}
.nw-btn.is-soft{height:36px;padding:0 14px;border-radius:10px;background:var(--soft);font-size:13px;font-weight:600;color:var(--ink)}.nw-btn.is-soft:hover{background:#ECE5D9}
.nw-btn.is-danger{background:#C0392B;color:#fff}
.nw-btn:disabled{opacity:.5;cursor:not-allowed}
.nw-icon-btn{flex:none;width:36px;height:36px;border-radius:50%;border:0;background:var(--soft);display:grid;place-items:center;cursor:pointer}
.nw-icon-btn:hover{background:#ECE5D9}
.nw-link-danger{border:0;background:none;color:#C0392B;font-weight:700;cursor:pointer;padding:8px 0}

.nw-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:24px}
.nw-card{display:flex;flex-direction:column;background:var(--white);border:1px solid var(--line);border-radius:20px;overflow:hidden;cursor:pointer;box-shadow:0 4px 18px rgba(0,0,0,.05);transition:box-shadow .2s,border-color .2s}
.nw-card:hover{border-color:#D9D2C6;box-shadow:0 8px 26px rgba(0,0,0,.09)}
.nw-cover{position:relative;height:176px;background:var(--soft)}
.nw-cover img{width:100%;height:100%;object-fit:cover;display:block}
.nw-order-tag{position:absolute;left:14px;top:14px;background:var(--ink);color:#fff;font-size:11px;font-weight:700;padding:6px 12px;border-radius:999px}
.nw-cat{position:absolute;right:14px;top:14px;max-width:55%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:rgba(255,255,255,.94);color:var(--ink);font-size:11px;font-weight:700;padding:6px 12px;border-radius:999px}
.nw-card-body{display:flex;flex-direction:column;gap:12px;padding:20px;flex:1}
.nw-meta{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.nw-card h3{margin:0;font-size:18px;line-height:1.3;font-weight:700;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.nw-card p{margin:0;color:var(--mute);font-size:13px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.nw-card-foot{margin-top:auto;padding-top:12px;border-top:1px solid var(--line);display:flex;justify-content:space-between;align-items:center}
.nw-tags{display:flex;gap:8px}
.nw-file-tag{font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;padding:5px 10px;border-radius:8px}
.nw-file-tag.is-img{background:#DBEAFE;color:#1E40AF}.nw-file-tag.is-pdf{background:#FEE2E2;color:#B91C1C}
.nw-link{color:var(--orange);font-weight:700;font-size:13px}

.nw-date{display:inline-flex;align-items:center;gap:6px;background:var(--soft);padding:5px 10px;border-radius:8px;font-size:12px;font-weight:700}
.nw-badge{display:inline-flex;align-items:center;gap:6px;padding:5px 12px 5px 10px;border-radius:999px;font-size:12px;font-weight:700;white-space:nowrap}
.nw-badge i{width:6px;height:6px;border-radius:50%;background:currentColor}
.nw-badge.is-pending{background:#FFF1E0;color:#C2410C}.nw-badge.is-published{background:#D1FAE5;color:#065F46}
.nw-chip{background:var(--white);border:1px solid var(--line);padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600}
.nw-muted{color:var(--mute);font-size:12px}

.nw-empty{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;padding:64px 16px;background:var(--white);border:1px dashed #D9D2C6;border-radius:20px;color:var(--mute)}
.nw-empty h2{margin:0;color:var(--ink);font-size:20px}.nw-empty p{margin:0 0 8px}

.nw-overlay{position:fixed;inset:0;z-index:50;background:rgba(17,17,17,.5);display:flex;align-items:flex-start;justify-content:center;padding:48px 16px;overflow-y:auto}
.nw-modal{width:100%;max-width:640px;background:var(--white);border-radius:24px;padding:32px;box-shadow:0 24px 64px rgba(0,0,0,.25);display:flex;flex-direction:column;gap:20px;animation:nw-in .18s ease-out}
.nw-modal.is-wide{max-width:960px}
@keyframes nw-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.nw-modal-head{display:flex;justify-content:space-between;gap:16px;align-items:flex-start}
.nw-modal-head h2{margin:0;font-size:24px;font-weight:800}
.nw-modal-head p{margin:6px 0 0;color:var(--mute);font-size:13px}

.nw-form{display:flex;flex-direction:column;gap:20px}
.nw-row{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.nw-field{display:flex;flex-direction:column;gap:8px;min-width:0}
.nw-label{font-size:12px;font-weight:700}.nw-label em{font-style:normal;font-weight:400;color:var(--mute);margin-left:6px}
.nw-input{width:100%;min-height:48px;padding:12px 16px;background:var(--white);border:1px solid var(--line);border-radius:12px;outline:0}
.nw-input::placeholder{color:#9A948A}
.nw-input:focus,.nw-input.is-open{border-color:var(--orange);box-shadow:0 0 0 1px var(--orange)}
.nw-input.has-error{border-color:#C0392B}
textarea.nw-input{resize:vertical;min-height:84px}
.nw-help{margin:0;font-size:12px;color:var(--mute)}
.nw-error{margin:0;font-size:12px;font-weight:600;color:#C0392B}

.nw-dropdown{position:relative}
.nw-dropdown-btn{display:flex;align-items:center;justify-content:space-between;cursor:pointer;text-align:left}
.nw-menu{position:absolute;z-index:5;left:0;right:0;top:calc(100% + 6px);margin:0;padding:8px;list-style:none;background:var(--white);border:1px solid var(--line);border-radius:14px;box-shadow:0 12px 32px rgba(0,0,0,.16);display:flex;flex-direction:column;gap:4px}
.nw-menu button{width:100%;display:flex;align-items:center;justify-content:space-between;padding:8px 10px;border:0;border-radius:9px;background:transparent;cursor:pointer}
.nw-menu button:hover,.nw-menu button.is-selected{background:var(--soft)}
.nw-menu button svg{color:var(--orange)}

.nw-files{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.nw-files.is-stacked{grid-template-columns:1fr}
.nw-drop{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:160px;padding:16px;background:#FFFDFA;border:1.5px dashed #D9D2C6;border-radius:16px;cursor:pointer;text-align:center}
.nw-drop:hover,.nw-drop.is-drag{border-color:var(--orange);background:var(--orange-soft)}
.nw-drop.has-error{border-color:#C0392B}
.nw-drop strong{font-size:13px}.nw-drop span{font-size:12px;color:var(--mute)}.nw-drop small{font-size:11px;color:#9A948A}
.nw-drop .nw-drop-icon{width:44px;height:44px;border-radius:50%;background:var(--orange-soft);color:var(--orange);display:grid;place-items:center}
.nw-file-row{display:flex;align-items:center;gap:14px;padding:12px 16px 12px 12px;border:1px solid var(--line);border-radius:14px;min-width:0}
.nw-file-thumb{width:48px;height:48px;border-radius:10px;object-fit:cover;flex:none;background:var(--soft)}
.nw-file-icon{width:48px;height:48px;border-radius:10px;flex:none;display:grid;place-items:center;font-weight:800;font-size:13px}
.nw-file-icon.is-pdf{background:#FEE2E2;color:#B91C1C}
.nw-file-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
.nw-file-info strong{font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nw-file-info span{font-size:12px}.is-ok{color:#0E7A55}.is-progress{color:var(--orange)}.nw-file-info .is-error{color:#C0392B}
.nw-progress{height:6px;border-radius:3px;background:#EFE9DF;overflow:hidden}.nw-progress div{height:100%;background:var(--orange);transition:width .12s linear}

.nw-confirm{display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:center;padding:14px 16px;background:#FDECEA;border-radius:14px}
.nw-confirm p{margin:0;font-weight:600;color:#8A2A20}.nw-confirm div{display:flex;gap:8px}.nw-confirm .nw-btn{height:38px}
.nw-modal-foot{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.nw-modal-foot>div{display:flex;gap:12px;margin-left:auto}

.nw-detail-top{display:flex;justify-content:space-between;align-items:center;gap:12px}
.nw-detail-meta{display:flex;flex-wrap:wrap;align-items:center;gap:10px}
.nw-detail{display:grid;grid-template-columns:minmax(0,420px) minmax(0,1fr);gap:32px;align-items:start}
.nw-detail-img{margin:0;display:flex;flex-direction:column;gap:10px}
.nw-detail-img img{width:100%;aspect-ratio:420/340;object-fit:cover;border-radius:16px;background:var(--soft)}
.nw-detail-img figcaption{font-size:12px;color:var(--mute)}
.nw-detail-info{display:flex;flex-direction:column;gap:14px;min-width:0}
.nw-detail-info h2{margin:0;font-size:26px;line-height:1.2;font-weight:800}
.nw-detail-desc{margin:0;color:var(--mute);font-size:14px}
.nw-detail-info hr{width:100%;border:0;border-top:1px solid var(--line);margin:2px 0}
.nw-detail-info h3{margin:0;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--mute)}
.nw-attach{display:flex;flex-direction:column;gap:10px;padding:12px 14px;background:var(--bg);border:1px solid var(--line);border-radius:14px}
.nw-attach-head{display:flex;align-items:center;gap:12px;min-width:0}
.nw-attach-head>div{display:flex;flex-direction:column;min-width:0}
.nw-attach-head strong{font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nw-attach-head span{font-size:12px;color:var(--mute)}
.nw-attach-actions{display:flex;gap:8px;flex-wrap:wrap}
.nw-detail-foot{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding-top:20px;border-top:1px solid var(--line)}
.nw-detail-foot>div{display:flex;gap:12px;flex-wrap:wrap}

.nw-toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:60;background:var(--ink);color:#fff;padding:12px 20px;border-radius:12px;font-weight:600;box-shadow:0 8px 24px rgba(0,0,0,.25)}

@media (max-width:820px){
  .nw-root{padding:24px 16px 48px}
  .nw-detail{grid-template-columns:1fr}
  .nw-row,.nw-files{grid-template-columns:1fr}
  .nw-modal{padding:24px 20px;border-radius:20px}
  .nw-search{width:100%}
}
@media (prefers-reduced-motion:reduce){.nw-modal{animation:none}.nw-card,.nw-btn,.nw-progress div{transition:none}}
`;