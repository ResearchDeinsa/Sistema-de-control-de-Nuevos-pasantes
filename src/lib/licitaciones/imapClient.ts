import tls from "tls";
import { buildLicitacionesFromPdf } from "@/src/lib/licitaciones/pdfParser";
import type {
  LicitacionItem,
  LicitacionSourceFolder,
} from "@/src/services/adminTypes";

export interface ImapSyncCredentials {
  host: string;
  port: number;
  user: string;
  pass: string;
}

export interface ImapSyncResult {
  ok: boolean;
  configured: boolean;
  host: string;
  port: number;
  userEmail?: string;
  inboxCount: number;
  spamCount: number;
  lastInboxSubject?: string;
  lastSpamSubject?: string;
  newLicitaciones: LicitacionItem[];
  newSeenKeys: string[];
  error?: string;
}

export function resolveImapCredentials(): ImapSyncCredentials | null {
  const host = (
    process.env.WEBMAIL_IMAP_HOST || "mail.deinsaglobal.com"
  ).trim();
  const port = Number(process.env.WEBMAIL_IMAP_PORT || 993);
  const user = (process.env.WEBMAIL_IMAP_USER || "").trim();
  const pass = process.env.WEBMAIL_IMAP_PASS || "";

  if (!host || !user || !pass) return null;
  return {
    host,
    port: Number.isFinite(port) && port > 0 ? port : 993,
    user,
    pass,
  };
}

function decodeMimeWord(input: string): string {
  return input.replace(
    /=\?([^?]+)\?(B|Q)\?([^?]*)\?=/gi,
    (_m, _charset: string, enc: string, payload: string) => {
      try {
        if (enc.toUpperCase() === "B") {
          return Buffer.from(payload, "base64").toString("utf8");
        }
        const cleaned = payload
          .replace(/_/g, " ")
          .replace(/=([0-9A-Fa-f]{2})/g, (_h, hex) =>
            String.fromCharCode(parseInt(hex, 16))
          );
        return Buffer.from(cleaned, "latin1").toString("utf8");
      } catch {
        return payload;
      }
    }
  );
}

function escapeImapString(val: string): string {
  return `"${val.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

class ReadOnlyImapSession {
  private socket: tls.TLSSocket | null = null;
  private buffer = Buffer.alloc(0);
  private tagCounter = 0;

  async connect(host: string, port: number): Promise<void> {
    await new Promise<void>((resolve, reject) => {
      const sock = tls.connect(
        {
          host,
          port,
          servername: host,
          rejectUnauthorized: false,
        },
        () => resolve()
      );
      sock.setTimeout(15000);
      sock.on("timeout", () => {
        sock.destroy(new Error("Tiempo de espera agotado conectando a Webmail."));
      });
      sock.on("error", (err) => reject(err));
      sock.on("data", (chunk: Buffer) => {
        this.buffer = Buffer.concat([this.buffer, chunk]);
      });
      this.socket = sock;
    });

    await this.waitForLine(
      (line) => line.startsWith("* OK") || line.startsWith("* PREAUTH")
    );
  }

  private waitForLine(predicate: (line: string) => boolean): Promise<string> {
    return new Promise((resolve, reject) => {
      const check = () => {
        const str = this.buffer.toString("latin1");
        const idx = str.indexOf("\r\n");
        if (idx !== -1) {
          const line = str.slice(0, idx);
          this.buffer = this.buffer.subarray(idx + 2);
          if (predicate(line)) {
            cleanup();
            resolve(line);
            return;
          }
          check();
        }
      };
      const onData = () => check();
      const onErr = (e: Error) => {
        cleanup();
        reject(e);
      };
      const timer = setTimeout(() => {
        cleanup();
        reject(new Error("Timeout esperando respuesta del servidor Webmail."));
      }, 15000);
      const cleanup = () => {
        clearTimeout(timer);
        this.socket?.off("data", onData);
        this.socket?.off("error", onErr);
      };
      this.socket?.on("data", onData);
      this.socket?.on("error", onErr);
      check();
    });
  }

  async command(cmd: string): Promise<{ status: string; raw: Buffer }> {
    if (!this.socket) throw new Error("Sin conexión Webmail.");
    this.tagCounter += 1;
    const tag = `A${String(this.tagCounter).padStart(4, "0")}`;
    this.socket.write(`${tag} ${cmd}\r\n`);

    return new Promise((resolve, reject) => {
      const tagOkPrefix = `${tag} OK`;
      const tagNoPrefix = `${tag} NO`;
      const tagBadPrefix = `${tag} BAD`;

      const checkDone = () => {
        const str = this.buffer.toString("latin1");
        const lines = str.split("\r\n");
        for (let i = 0; i < lines.length - 1; i += 1) {
          const line = lines[i];
          if (
            line.startsWith(tagOkPrefix) ||
            line.startsWith(tagNoPrefix) ||
            line.startsWith(tagBadPrefix)
          ) {
            const consumedLen =
              lines.slice(0, i + 1).join("\r\n").length + 2;
            const payload = this.buffer.subarray(0, consumedLen);
            this.buffer = this.buffer.subarray(consumedLen);
            cleanup();
            resolve({ status: line, raw: payload });
            return;
          }
        }
      };

      const onData = () => checkDone();
      const onErr = (e: Error) => {
        cleanup();
        reject(e);
      };
      const timer = setTimeout(() => {
        cleanup();
        reject(
          new Error(`Timeout ejecutando consulta Webmail (${cmd.split(" ")[0]})`)
        );
      }, 20000);
      const cleanup = () => {
        clearTimeout(timer);
        this.socket?.off("data", onData);
        this.socket?.off("error", onErr);
      };
      this.socket?.on("data", onData);
      this.socket?.on("error", onErr);
      checkDone();
    });
  }

  close() {
    try {
      this.socket?.write("ZZZZ LOGOUT\r\n");
    } catch {
      // ignore
    }
    this.socket?.destroy();
    this.socket = null;
  }
}

interface ExtractedPdfAttachment {
  fileName: string;
  buffer: Buffer;
}

function parseRawEmailMetadata(rawText: string): {
  subject: string;
  from: string;
  dateStr: string;
  messageId: string;
  pdfs: ExtractedPdfAttachment[];
} {
  const splitIdx = rawText.indexOf("\r\n\r\n");
  const headerBlock = splitIdx !== -1 ? rawText.slice(0, splitIdx) : rawText;
  const unfolded = headerBlock.replace(/\r?\n[ \t]+/g, " ");

  const getHeader = (name: string) => {
    const match = unfolded.match(new RegExp(`^${name}:\\s*(.+)$`, "im"));
    return match ? decodeMimeWord(match[1].trim()) : "";
  };

  const subject = getHeader("Subject") || "Correo sin asunto";
  const from = getHeader("From") || "Webmail Corporativo";
  const dateStr = getHeader("Date") || "";
  const messageId = getHeader("Message-ID") || "";

  const pdfs: ExtractedPdfAttachment[] = [];
  const boundaryMatches = Array.from(
    rawText.matchAll(/boundary="?([^"\r\n;]+)"?/gi)
  );
  const boundaries = Array.from(new Set(boundaryMatches.map((m) => m[1])));

  for (const boundary of boundaries) {
    const parts = rawText.split(`--${boundary}`);
    for (const part of parts) {
      if (!/application\/pdf|\.pdf/i.test(part)) continue;
      const partSplit = part.indexOf("\r\n\r\n");
      if (partSplit === -1) continue;
      const partHeaders = part.slice(0, partSplit);
      if (partHeaders.includes("boundary=")) continue;
      const partBody = part.slice(partSplit + 4);
      const nameMatch = partHeaders.match(
        /(?:filename|name)="?([^"\r\n;]+\.pdf)"?/i
      );
      const fileName = decodeMimeWord(nameMatch?.[1] || "licitaciones.pdf");
      if (/base64/i.test(partHeaders)) {
        const cleanB64 = partBody.replace(/[^A-Za-z0-9+/=]/g, "");
        if (cleanB64.length > 32) {
          pdfs.push({
            fileName,
            buffer: Buffer.from(cleanB64, "base64"),
          });
        }
      }
    }
  }

  return { subject, from, dateStr, messageId, pdfs };
}

/**
 * Sincroniza Webmail (mail.deinsaglobal.com:993) en modo ESTRICTAMENTE SOLO LECTURA:
 * usa EXAMINE + BODY.PEEK[] para no marcar correos como leídos ni modificar nada en el buzón.
 */
export async function syncWebmailReadOnly(params: {
  seenEmailKeys?: string[];
}): Promise<ImapSyncResult> {
  const creds = resolveImapCredentials();
  const host = (
    process.env.WEBMAIL_IMAP_HOST || "mail.deinsaglobal.com"
  ).trim();
  const port = Number(process.env.WEBMAIL_IMAP_PORT || 993);

  if (!creds) {
    return {
      ok: false,
      configured: false,
      host,
      port,
      inboxCount: 0,
      spamCount: 0,
      newLicitaciones: [],
      newSeenKeys: [],
      error:
        "Faltan las variables WEBMAIL_IMAP_USER y WEBMAIL_IMAP_PASS en Vercel (Settings -> Environment Variables).",
    };
  }

  const seenSet = new Set(params.seenEmailKeys || []);
  const isFirstSync = seenSet.size === 0;
  const newSeenKeys: string[] = [];
  const newLicitaciones: LicitacionItem[] = [];
  let inboxCount = 0;
  let spamCount = 0;
  let lastInboxSubject: string | undefined;
  let lastSpamSubject: string | undefined;

  const client = new ReadOnlyImapSession();
  try {
    await client.connect(creds.host, creds.port);
    const loginRes = await client.command(
      `LOGIN ${escapeImapString(creds.user)} ${escapeImapString(creds.pass)}`
    );
    if (!loginRes.status.includes(" OK")) {
      return {
        ok: false,
        configured: true,
        host: creds.host,
        port: creds.port,
        userEmail: creds.user,
        inboxCount: 0,
        spamCount: 0,
        newLicitaciones: [],
        newSeenKeys: [],
        error: "No fue posible autenticar la lectura del correo corporativo.",
      };
    }

    const folderPlan: { mailboxes: string[]; folder: LicitacionSourceFolder }[] =
      [
        { mailboxes: ["INBOX"], folder: "INBOX" },
        { mailboxes: ["INBOX.spam", "INBOX.Junk", "Spam", "Junk"], folder: "SPAM" },
      ];

    for (const plan of folderPlan) {
      let openedAny = false;
      for (const mailbox of plan.mailboxes) {
        // EXAMINE abre el buzón en modo SOLO LECTURA (RFC 3501)
        const examineRes = await client.command(
          `EXAMINE ${escapeImapString(mailbox)}`
        );
        if (!examineRes.status.includes(" OK")) continue;

        openedAny = true;
        const existsMatch = examineRes.raw
          .toString("latin1")
          .match(/\*\s+(\d+)\s+EXISTS/i);
        const existsCount = existsMatch ? Number(existsMatch[1]) : 0;

        if (plan.folder === "INBOX") inboxCount = existsCount;
        else spamCount += existsCount;

        if (existsCount <= 0) {
          if (plan.folder === "INBOX") break;
          continue;
        }

        const matchedUidSet = new Set<string>();
        const searchQueries =
          plan.folder === "INBOX"
            ? ['UID SEARCH SUBJECT "Reporte de Licitaciones"']
            : ["UID SEARCH ALL"];

        for (const sq of searchQueries) {
          const sRes = await client.command(sq);
          if (sRes.status.includes(" OK")) {
            const searchLines = sRes.raw
              .toString("latin1")
              .split("\r\n")
              .filter((l) => l.startsWith("* SEARCH"));
            for (const sl of searchLines) {
              const ids = sl.replace("* SEARCH", "").trim().split(/\s+/).filter(Boolean);
              for (const uid of ids) matchedUidSet.add(uid);
            }
          }
        }

        const unseenUids = Array.from(matchedUidSet)
          .sort((a, b) => Number(a) - Number(b))
          .filter((uid) => !seenSet.has(`${mailbox}:UID:${uid}`))
          .slice(plan.folder === "INBOX" ? -40 : -20);

        if (unseenUids.length === 0) {
          if (plan.folder === "INBOX" && openedAny) break;
          continue;
        }

        const headerRes = await client.command(
          `UID FETCH ${unseenUids.join(",")} (UID BODY.PEEK[HEADER.FIELDS (FROM SUBJECT DATE MESSAGE-ID CONTENT-TYPE)])`
        );
        const headerText = headerRes.raw.toString("latin1");
        const msgMatches = headerText.matchAll(
          /\*\s+\d+\s+FETCH\s+\(UID\s+(\d+)[\s\S]*?\{(\d+)\}\r\n([\s\S]*?)(?=\*\s+\d+\s+FETCH|\r\nA\d{4}\s+OK)/g
        );

        const candidates: {
          uid: string;
          subject: string;
          from: string;
          dateMs: number;
          key: string;
        }[] = [];

        for (const m of msgMatches) {
          const uid = m[1];
          const hdr = m[3] || "";
          const meta = parseRawEmailMetadata(`${hdr}\r\n\r\n`);
          if (plan.folder === "INBOX") lastInboxSubject = meta.subject;
          else lastSpamSubject = meta.subject;

          const uidKey = `${mailbox}:UID:${uid}`;
          const msgKey = `${mailbox}:${uid}:${meta.messageId || meta.subject}`;
          if (seenSet.has(uidKey) || seenSet.has(msgKey)) continue;

          const looksRelevant =
            /licita|reporte|sicop|secop|concurso|compra|cartel|latam|costarica@|prueba/i.test(
              `${meta.subject} ${meta.from}`
            ) || (plan.folder === "SPAM" && /multipart/i.test(hdr));

          seenSet.add(uidKey);
          seenSet.add(msgKey);
          newSeenKeys.push(uidKey, msgKey);

          if (looksRelevant) {
            const parsedDate = meta.dateStr ? Date.parse(meta.dateStr) : NaN;
            candidates.push({
              uid,
              subject: meta.subject,
              from: meta.from,
              dateMs: Number.isFinite(parsedDate) ? parsedDate : Date.now(),
              key: uidKey,
            });
          }
        }

        const sortedCandidates = candidates.sort(
          (a, b) => Number(a.uid) - Number(b.uid)
        );
        const maxUid =
          sortedCandidates.length > 0
            ? sortedCandidates[sortedCandidates.length - 1].uid
            : "";

        for (const item of sortedCandidates) {
          const fullRes = await client.command(`UID FETCH ${item.uid} BODY.PEEK[]`);
          const fullText = fullRes.raw.toString("latin1");
          const literalStart = fullText.indexOf("}\r\n");
          const rawMail =
            literalStart !== -1 ? fullText.slice(literalStart + 3) : fullText;
          const parsed = parseRawEmailMetadata(rawMail);
          const shouldAlert =
            plan.folder === "SPAM" || !isFirstSync || item.uid === maxUid;

          if (parsed.pdfs.length > 0) {
            for (const pdf of parsed.pdfs) {
              const pdfDataUrl =
                sortedCandidates.length <= 3 && pdf.buffer.length <= 250 * 1024
                  ? `data:application/pdf;base64,${pdf.buffer.toString("base64")}`
                  : undefined;
              const built = buildLicitacionesFromPdf({
                buffer: pdf.buffer,
                fileName: pdf.fileName,
                sourceFolder: plan.folder,
                fromEmail: parsed.from || item.from,
                emailSubject: parsed.subject || item.subject,
                emailUid: `${mailbox}:${item.uid}`,
                receivedAt: item.dateMs,
                pdfDataUrl,
              }).map((entry) => ({
                ...entry,
                alertPendingApproval: shouldAlert,
              }));
              newLicitaciones.push(...built);
            }
          } else if (
            /licita|reporte|sicop|secop|cartel|prueba/i.test(
              `${parsed.subject || item.subject} ${parsed.from || item.from}`
            )
          ) {
            const id = `fase-${item.dateMs}-${item.uid}`;
            newLicitaciones.push({
              id,
              code: `CORREO-${item.uid}`,
              title: (parsed.subject || item.subject).slice(0, 140),
              entity: parsed.from || item.from,
              portalOrSource:
                plan.folder === "SPAM"
                  ? "Rescatada de Spam · Webmail"
                  : "Correo Corporativo · Webmail",
              sourceFolder: plan.folder,
              fromEmail: parsed.from || item.from,
              emailSubject: parsed.subject || item.subject,
              emailUid: `${mailbox}:${item.uid}`,
              receivedAt: item.dateMs,
              status: "sin_asignar",
              rescuedFromSpam: plan.folder === "SPAM",
              subfases: [
                {
                  id: `${id}-sf-1`,
                  order: 1,
                  code: `MAIL-${item.uid}`,
                  title: (parsed.subject || item.subject).slice(0, 180),
                  entity: parsed.from || item.from,
                  closingDateLabel: "Por confirmar en correo",
                  done: false,
                },
              ],
              alertPendingApproval: shouldAlert,
              createdAt: item.dateMs,
              updatedAt: item.dateMs,
            });
          }
        }

        if (plan.folder === "INBOX" && openedAny) break;
      }
    }

    return {
      ok: true,
      configured: true,
      host: creds.host,
      port: creds.port,
      userEmail: creds.user,
      inboxCount,
      spamCount,
      lastInboxSubject,
      lastSpamSubject,
      newLicitaciones,
      newSeenKeys,
    };
  } catch (err) {
    return {
      ok: false,
      configured: true,
      host: creds.host,
      port: creds.port,
      userEmail: creds.user,
      inboxCount,
      spamCount,
      newLicitaciones: [],
      newSeenKeys: [],
      error:
        err instanceof Error
          ? err.message
          : "No se pudo consultar Webmail en modo solo lectura.",
    };
  } finally {
    client.close();
  }
}
