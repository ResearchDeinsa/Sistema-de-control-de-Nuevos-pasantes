import zlib from "zlib";
import type {
  LicitacionItem,
  LicitacionSourceFolder,
  LicitacionSubfase,
} from "@/src/services/adminTypes";

interface ParsedCMap {
  byteSize: 1 | 2;
  map: Map<string, string>;
}

function decodePdfLiteralString(raw: string): string {
  let out = "";
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch === "\\" && i + 1 < raw.length) {
      const next = raw[i + 1];
      if (next === "n") {
        out += "\n";
        i += 1;
      } else if (next === "r") {
        out += "\r";
        i += 1;
      } else if (next === "t") {
        out += " ";
        i += 1;
      } else if (next === "(" || next === ")" || next === "\\") {
        out += next;
        i += 1;
      } else if (/[0-7]/.test(next)) {
        const oct = raw.slice(i + 1, i + 4).match(/^[0-7]{1,3}/)?.[0] || "";
        if (oct) {
          out += String.fromCharCode(parseInt(oct, 8));
          i += oct.length;
        }
      } else {
        out += next;
        i += 1;
      }
    } else {
      out += ch;
    }
  }
  return out;
}

function utf16HexToString(hex: string): string {
  const clean = hex.replace(/\s+/g, "");
  if (!clean) return "";
  if (clean.length === 4) {
    return String.fromCharCode(parseInt(clean, 16));
  }
  if (clean.length === 8) {
    const hi = parseInt(clean.slice(0, 4), 16);
    const lo = parseInt(clean.slice(4, 8), 16);
    if (hi >= 0xd800 && hi <= 0xdbff && lo >= 0xdc00 && lo <= 0xdfff) {
      return String.fromCharCode(hi, lo);
    }
  }
  let out = "";
  for (let i = 0; i + 3 < clean.length; i += 4) {
    out += String.fromCharCode(parseInt(clean.slice(i, i + 4), 16));
  }
  return out || String.fromCharCode(parseInt(clean, 16));
}

function parseToUnicodeCMap(cmapText: string): ParsedCMap {
  const map = new Map<string, string>();
  let byteSize: 1 | 2 = 2;

  const csMatch = cmapText.match(
    /begincodespacerange\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/
  );
  if (csMatch && csMatch[1].length <= 2) {
    byteSize = 1;
  }

  const bfcharBlocks = cmapText.matchAll(
    /beginbfchar([\s\S]*?)endbfchar/g
  );
  for (const blk of bfcharBlocks) {
    const pairs = blk[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g);
    for (const p of pairs) {
      map.set(p[1].toUpperCase(), utf16HexToString(p[2]));
    }
  }

  const bfrangeBlocks = cmapText.matchAll(
    /beginbfrange([\s\S]*?)endbfrange/g
  );
  for (const blk of bfrangeBlocks) {
    const ranges = blk[1].matchAll(
      /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g
    );
    for (const r of ranges) {
      const start = parseInt(r[1], 16);
      const end = parseInt(r[2], 16);
      let dst = parseInt(r[3], 16);
      const hexLen = r[1].length;
      if (end - start > 1024) continue;
      for (let code = start; code <= end; code += 1) {
        const key = code.toString(16).toUpperCase().padStart(hexLen, "0");
        map.set(key, String.fromCodePoint(dst));
        dst += 1;
      }
    }
  }

  return { byteSize, map };
}

function decodeHexWithCMap(hex: string, cmap?: ParsedCMap): string {
  const clean = hex.replace(/\s+/g, "").toUpperCase();
  if (!clean) return "";
  if (cmap && cmap.map.size > 0) {
    const step = cmap.byteSize * 2;
    let out = "";
    for (let i = 0; i + step <= clean.length; i += step) {
      const token = clean.slice(i, i + step);
      const mapped = cmap.map.get(token);
      if (mapped !== undefined) {
        out += mapped;
      }
    }
    if (out) return out;
  }
  return utf16HexToString(clean);
}

function extractLinesFromContentStream(
  content: string,
  fontMap: Map<string, ParsedCMap>
): string[] {
  interface PosChunk {
    x: number;
    y: number;
    text: string;
    seq: number;
  }

  const chunks: PosChunk[] = [];
  let seq = 0;
  let currentFont = "";
  let curX = 0;
  let curY = 0;

  const btBlocks = content.match(/BT[\s\S]*?ET/g) || [];
  for (const block of btBlocks) {
    const tokenRegex =
      /(\/F\d+)\s+[\d.]+\s+Tf|([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+Tm|([-\d.]+)\s+([-\d.]+)\s+T[dD]|(<[0-9A-Fa-f\s]+>)\s*Tj|(\((?:\\.|[^\\()])*\))\s*Tj|(\[[\s\S]*?\])\s*TJ/g;
    let tok: RegExpExecArray | null;
    while ((tok = tokenRegex.exec(block)) !== null) {
      if (tok[1]) {
        currentFont = tok[1];
      } else if (tok[6] !== undefined && tok[7] !== undefined) {
        curX = parseFloat(tok[6]);
        curY = parseFloat(tok[7]);
      } else if (tok[8] !== undefined && tok[9] !== undefined) {
        curX += parseFloat(tok[8]);
        curY += parseFloat(tok[9]);
      } else if (tok[10]) {
        const cmap = fontMap.get(currentFont);
        const text = decodeHexWithCMap(tok[10].slice(1, -1), cmap);
        if (text) chunks.push({ x: curX, y: curY, text, seq: seq++ });
      } else if (tok[11]) {
        const text = decodePdfLiteralString(tok[11].slice(1, -1));
        if (text) chunks.push({ x: curX, y: curY, text, seq: seq++ });
      } else if (tok[12]) {
        const cmap = fontMap.get(currentFont);
        const inner = tok[12].slice(1, -1);
        let built = "";
        const subRe = /\(((?:\\.|[^\\()])*)\)|<([0-9A-Fa-f\s]+)>/g;
        let sub: RegExpExecArray | null;
        while ((sub = subRe.exec(inner)) !== null) {
          if (sub[1] !== undefined) built += decodePdfLiteralString(sub[1]);
          else if (sub[2] !== undefined)
            built += decodeHexWithCMap(sub[2], cmap);
        }
        if (built) chunks.push({ x: curX, y: curY, text: built, seq: seq++ });
      }
    }
  }

  if (chunks.length === 0) return [];

  // Agrupar fragmentos por coordenada vertical Y para reconstruir cada línea fielmente
  const rows = new Map<number, PosChunk[]>();
  for (const ch of chunks) {
    const rowKey = Math.round(ch.y / 2) * 2;
    const list = rows.get(rowKey) || [];
    list.push(ch);
    rows.set(rowKey, list);
  }

  // En PDFs con matriz invertida (1 0 0 -1) Y crece hacia abajo; si normal, Y decrece hacia abajo.
  // Conservamos el orden de lectura natural de los bloques del documento (por primer seq de cada fila).
  const orderedRows = Array.from(rows.values()).sort((a, b) => {
    const seqA = Math.min(...a.map((i) => i.seq));
    const seqB = Math.min(...b.map((i) => i.seq));
    return seqA - seqB;
  });

  return orderedRows
    .map((row) =>
      row
        .sort((a, b) => a.x - b.x || a.seq - b.seq)
        .map((c) => c.text)
        .join("")
        .replace(/\u00a0/g, " ")
        .replace(/[ \t]+/g, " ")
        .trim()
    )
    .filter(Boolean);
}

/**
 * Extrae texto legible de un Buffer PDF soportando FlateDecode, fuentes Type0/Type3 y CMaps ToUnicode.
 */
export function extractTextFromPdfBuffer(buffer: Buffer): string {
  const rawLatin = buffer.toString("latin1");

  // 1. Decodificar streams de objetos e identificar CMaps ToUnicode
  const cmapByObjId = new Map<string, ParsedCMap>();
  const contentStreams: string[] = [];

  const objStreamRe =
    /(\d+)\s+0\s+obj[\s\S]{0,300}?stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match: RegExpExecArray | null;
  while ((match = objStreamRe.exec(rawLatin)) !== null) {
    const objId = match[1];
    const startOffset = match.index + match[0].indexOf(match[2]);
    const endOffset = startOffset + match[2].length;
    const rawSlice = buffer.subarray(startOffset, endOffset);

    let decoded = "";
    try {
      decoded = zlib.inflateSync(rawSlice).toString("latin1");
    } catch {
      try {
        decoded = zlib.inflateRawSync(rawSlice).toString("latin1");
      } catch {
        decoded = rawSlice.toString("latin1");
      }
    }

    if (
      decoded.includes("beginbfchar") ||
      decoded.includes("beginbfrange")
    ) {
      cmapByObjId.set(objId, parseToUnicodeCMap(decoded));
    } else if (decoded.includes("BT")) {
      contentStreams.push(decoded);
    }
  }

  // 2. Mapear nombre de fuente (/F5, /F6...) -> CMap via /ToUnicode X 0 R sin cruzar límites endobj
  const fontObjToCmapId = new Map<string, string>();
  for (const objBlock of rawLatin.split(/\bendobj\b/)) {
    const hdrMatch = objBlock.match(/(\d+)\s+0\s+obj\b/);
    const tuMatch = objBlock.match(/\/ToUnicode\s+(\d+)\s+0\s+R/);
    if (hdrMatch && tuMatch) {
      fontObjToCmapId.set(hdrMatch[1], tuMatch[1]);
    }
  }

  const fontNameMap = new Map<string, ParsedCMap>();
  const fontRefRe = /(\/F\d+)\s+(\d+)\s+0\s+R/g;
  let fRef: RegExpExecArray | null;
  while ((fRef = fontRefRe.exec(rawLatin)) !== null) {
    const cmapObjId = fontObjToCmapId.get(fRef[2]);
    if (cmapObjId && cmapByObjId.has(cmapObjId)) {
      fontNameMap.set(fRef[1], cmapByObjId.get(cmapObjId)!);
    }
  }

  // 3. Extraer líneas ordenadas de todos los streams de contenido
  const allLines: string[] = [];
  for (const streamText of contentStreams) {
    allLines.push(...extractLinesFromContentStream(streamText, fontNameMap));
  }

  if (allLines.length > 0) {
    return allLines.join("\n").trim();
  }

  // Respaldo para PDFs sin FlateDecode
  const fallback = extractLinesFromContentStream(rawLatin, fontNameMap);
  return fallback.join("\n").trim();
}

function parseClosingTimestamp(text: string): {
  closingAt?: number;
  closingDateLabel: string;
} {
  if (/sin fecha de cierre/i.test(text)) {
    return {
      closingAt: undefined,
      closingDateLabel: "Sin fecha de cierre",
    };
  }
  const isoMatch = text.match(/\b(202\d-\d{2}-\d{2})(?:\s+(\d{1,2}:\d{2}))?/);
  if (isoMatch) {
    const hhmm = isoMatch[2] ? `${isoMatch[2]}:00` : "17:00:00";
    const dt = new Date(`${isoMatch[1]}T${hhmm}-06:00`);
    if (!Number.isNaN(dt.getTime())) {
      return {
        closingAt: dt.getTime(),
        closingDateLabel: isoMatch[2]
          ? `${isoMatch[1]} · ${isoMatch[2]}`
          : isoMatch[1],
      };
    }
  }
  const slashMatch = text.match(/\b(\d{1,2})[\/\-](\d{1,2})[\/\-](202\d)\b/);
  if (slashMatch) {
    const dd = slashMatch[1].padStart(2, "0");
    const mm = slashMatch[2].padStart(2, "0");
    const yyyy = slashMatch[3];
    const dt = new Date(`${yyyy}-${mm}-${dd}T17:00:00-06:00`);
    if (!Number.isNaN(dt.getTime())) {
      return {
        closingAt: dt.getTime(),
        closingDateLabel: `${yyyy}-${mm}-${dd}`,
      };
    }
  }
  return {
    closingAt: undefined,
    closingDateLabel: "Por confirmar en portal",
  };
}

function parseDelphosReportSubfases(
  lines: string[],
  fileName: string,
  parentId: string,
  now: number
): { searchDateLabel?: string; subfases: LicitacionSubfase[] } | null {
  const searchHeaderLine = lines.find((l) => /Fecha de b[úu]squeda:/i.test(l));
  const searchDateMatch = searchHeaderLine?.match(/\b(202\d-\d{2}-\d{2})\b/);
  const searchDateLabel = searchDateMatch?.[1];

  const expIndices: number[] = [];
  lines.forEach((line, idx) => {
    if (/Expediente:\s*[A-Za-z0-9._-]+/i.test(line)) {
      expIndices.push(idx);
    }
  });

  if (expIndices.length === 0) return null;

  const blocks: string[][] = [];
  let cursorStart = 0;

  // Saltar cabecera inicial DELPHOS / Fecha de búsqueda
  while (cursorStart < expIndices[0]) {
    if (
      /DELPHOS|Fecha de b[úu]squeda|Licitaciones relevantes/i.test(
        lines[cursorStart]
      )
    ) {
      cursorStart += 1;
    } else {
      break;
    }
  }

  for (let b = 0; b < expIndices.length; b += 1) {
    const expIdx = expIndices[b];
    const nextExpIdx =
      b + 1 < expIndices.length ? expIndices[b + 1] : lines.length;

    // El bloque termina en su línea https:// (si existe antes del siguiente Expediente)
    let endIdx = expIdx;
    for (let j = expIdx + 1; j < Math.min(expIdx + 7, nextExpIdx); j += 1) {
      endIdx = j;
      if (/https?:\/\//i.test(lines[j])) {
        break;
      }
      // Si ya empezó la siguiente tarjeta antes de encontrar URL, detenerse
      if (/^(ALTA|MEDIA|BAJA)\b/.test(lines[j])) {
        endIdx = j - 1;
        break;
      }
    }

    blocks.push(lines.slice(cursorStart, endIdx + 1));
    cursorStart = endIdx + 1;
  }

  const subfases: LicitacionSubfase[] = [];
  blocks.forEach((blk, idx) => {
    const joined = blk.join("\n");
    const expMatch = joined.match(/Expediente:\s*([A-Za-z0-9._/-]+)/i);
    const code = expMatch ? expMatch[1].trim() : `LIC-${now}-${idx + 1}`;
    const urlMatch = joined.match(/https?:\/\/[^\s]+/i);
    const portalUrl = urlMatch?.[0];

    const priorityLines: string[] = [];
    let category = "";
    let entity = "";
    let budgetLabel = "";
    let closingRaw = "";
    let aiHighlight = "";
    const titleParts: string[] = [];

    for (const line of blk) {
      let clean = line.trim();
      if (!clean) continue;
      if (/Expediente:/i.test(clean) || /^https?:\/\//i.test(clean)) continue;

      const badgeRe =
        /^(ALTA|MEDIA|BAJA|LA PLAZA DIGITAL|LA PLAZA|PLAZA|DIGITAL|DELPHOS|ADWISE|LA)\s*/;
      let matchedBadge = true;
      while (matchedBadge) {
        const bm = clean.match(badgeRe);
        if (
          bm &&
          !(bm[1] === "LA" && /^[a-záéíóúñ]/.test(clean.slice(bm[0].length)))
        ) {
          priorityLines.push(bm[1].trim());
          clean = clean.slice(bm[0].length).trim();
        } else {
          matchedBadge = false;
        }
      }
      if (!clean) continue;

      if (
        clean.includes("🧩") ||
        /^(Desarrollo web|Software|Consultor[ií]a|TI|Infraestructura|Cloud|Datos|IA|Marketing digital|Estrategia digital|Publicidad|Cumplimiento normativo|Control interno|Clima laboral|Outsourcing|Comunicaci[oó]n)\b/i.test(
          clean
        )
      ) {
        category = clean.replace(/🧩/g, "").trim();
        continue;
      }
      if (clean.includes("🤖")) {
        aiHighlight = clean.replace(/🤖/g, "").trim();
        continue;
      }
      if (
        clean.includes("💰") ||
        clean.includes("📅") ||
        /\|\s*(?:Sin fecha|202\d)/i.test(clean)
      ) {
        const parts = clean.split("|").map((p) => p.trim());
        for (const p of parts) {
          if (p.includes("💰") || /\b(COP|USD|CRC|MXN|PEN|\$)\b/i.test(p)) {
            budgetLabel = p.replace(/💰/g, "").trim();
          } else if (p.includes("📅") || /fecha|cierre|202\d/i.test(p)) {
            closingRaw = p.replace(/📅/g, "").trim();
          }
        }
        continue;
      }
      if (clean.includes("—") || clean.includes("·")) {
        entity = clean;
        continue;
      }
      if (!aiHighlight) {
        titleParts.push(clean);
      } else {
        aiHighlight = `${aiHighlight} ${clean}`.trim();
      }
    }

    const priorityLabel = Array.from(
      new Set(
        priorityLines
          .join(" ")
          .replace(/\s+/g, " ")
          .trim()
          .split(" ")
      )
    )
      .filter(Boolean)
      .join(" ");

    const title =
      titleParts.join(" ").replace(/\s+/g, " ").trim() ||
      `Licitación ${code} (${fileName})`;
    const { closingAt, closingDateLabel } = parseClosingTimestamp(
      closingRaw || joined
    );

    subfases.push({
      id: `${parentId}-sf-${idx + 1}`,
      order: idx + 1,
      code,
      title: title.slice(0, 260),
      entity: entity || "Entidad / Portal LATAM",
      priorityLabel: priorityLabel || undefined,
      category: category || undefined,
      budgetLabel: budgetLabel || undefined,
      closingDateLabel:
        closingRaw && /sin fecha/i.test(closingRaw)
          ? "Sin fecha de cierre"
          : closingDateLabel,
      closingAt,
      aiHighlight: aiHighlight || undefined,
      portalUrl,
      done: false,
    });
  });

  return subfases.length > 0 ? { searchDateLabel, subfases } : null;
}

export interface BuildLicitacionesFromPdfInput {
  buffer: Buffer;
  fileName: string;
  sourceFolder: LicitacionSourceFolder;
  fromEmail?: string;
  emailSubject?: string;
  emailUid?: string;
  receivedAt?: number;
  pdfDataUrl?: string;
}

/**
 * Convierte un correo/PDF en 1 Fase (el correo/reporte) cuyas Subfases son todas las licitaciones del PDF.
 */
export function buildLicitacionesFromPdf(
  input: BuildLicitacionesFromPdfInput
): LicitacionItem[] {
  const now = input.receivedAt || Date.now();
  const text = extractTextFromPdfBuffer(input.buffer);
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 1);

  const rescuedFromSpam = input.sourceFolder === "SPAM";
  const portalOrSource = rescuedFromSpam
    ? "Rescatada de Spam · Webmail"
    : input.sourceFolder === "INBOX"
    ? "Correo Corporativo · Webmail"
    : "Carga PDF Licitaciones";

  const id = `fase-${now}-${Math.random().toString(36).slice(2, 6)}`;
  const delphos = parseDelphosReportSubfases(
    lines,
    input.fileName,
    id,
    now
  );

  if (delphos && delphos.subfases.length > 0) {
    const mailCode = input.emailUid
      ? `CORREO-${input.emailUid.replace(/[^A-Za-z0-9_-]/g, "")}`
      : `PDF-${delphos.searchDateLabel || String(now).slice(-5)}`;
    return [
      {
        id,
        code: mailCode,
        title: `${input.emailSubject || "Reporte de Licitaciones LATAM"}${
          delphos.searchDateLabel ? ` · ${delphos.searchDateLabel}` : ""
        } (${delphos.subfases.length} licitaciones)`,
        entity: input.fromEmail || "costarica@deinsaglobal.com",
        searchDateLabel: delphos.searchDateLabel,
        portalOrSource,
        sourceFolder: input.sourceFolder,
        fromEmail: input.fromEmail,
        emailSubject: input.emailSubject || input.fileName,
        emailUid: input.emailUid,
        receivedAt: now,
        status: "sin_asignar",
        rescuedFromSpam,
        pdfFileName: input.fileName,
        pdfSummary: `Contiene ${delphos.subfases.length} licitaciones listas para revisar y asignar por subfase.`,
        pdfDataUrl: input.pdfDataUrl,
        subfases: delphos.subfases,
        alertPendingApproval: true,
        createdAt: now,
        updatedAt: now,
      },
    ];
  }

  // Respaldo para PDFs individuales sin estructura DELPHOS
  const codeMatches = Array.from(
    text.matchAll(
      /\b(CO\d+\.REQ\.\d+|202\d[A-Z]{1,4}-\d{4,10}-\d{4,10}|LIC-\d{4}-\d{2,5}|SICOP-\d+|SECOP-\d+)\b/gi
    )
  );
  const code =
    codeMatches[0]?.[1]?.toUpperCase() ||
    `LIC-${new Date().getFullYear()}-${String(now).slice(-4)}`;
  const { closingAt, closingDateLabel } = parseClosingTimestamp(text);
  const titleCandidate =
    lines.find(
      (l) =>
        l.length >= 12 &&
        !/^p[aá]gina\s+\d/i.test(l) &&
        !/^reporte de licitaciones/i.test(l)
    ) ||
    input.emailSubject ||
    input.fileName.replace(/\.pdf$/i, "");
  const urlMatch = text.match(/https?:\/\/[^\s]+/i);
  const blankSummary =
    lines.slice(0, 6).join(" · ").slice(0, 350) ||
    `Documento PDF adjunto: ${input.fileName} (sin texto extraíble o en blanco).`;

  return [
    {
      id,
      code: input.emailUid
        ? `CORREO-${input.emailUid.replace(/[^A-Za-z0-9_-]/g, "")}`
        : code,
      title: `${input.emailSubject || input.fileName} (1 licitación)`,
      entity: input.fromEmail || "Webmail Corporativo",
      portalOrSource,
      sourceFolder: input.sourceFolder,
      fromEmail: input.fromEmail,
      emailSubject: input.emailSubject || input.fileName,
      emailUid: input.emailUid,
      receivedAt: now,
      status: "sin_asignar",
      rescuedFromSpam,
      pdfFileName: input.fileName,
      pdfSummary: blankSummary,
      pdfDataUrl: input.pdfDataUrl,
      subfases: [
        {
          id: `${id}-sf-1`,
          order: 1,
          code,
          title: titleCandidate.slice(0, 220),
          entity: input.fromEmail || "Documento PDF adjunto",
          closingDateLabel,
          closingAt,
          aiHighlight: blankSummary,
          portalUrl: urlMatch?.[0],
          done: false,
        },
      ],
      alertPendingApproval: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
}
