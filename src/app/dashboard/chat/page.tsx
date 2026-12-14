"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import { AdminStateService } from "@/src/services/adminStateService";
import type { ChatMessage, PasanteUser } from "@/src/services/adminTypes";
import { useDashboard } from "@/src/components/dashboard/DashboardProvider";
import { getFullName } from "@/src/services/profileService";
import { auth } from "@/src/lib/firebase/config";

export default function PasanteChatPage() {
  const { profile, isSuperAdminPreview } = useDashboard();
  const [pasante, setPasante] = useState<PasanteUser | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [resolvedEmail, setResolvedEmail] = useState("");
  const [resolvedName, setResolvedName] = useState("");
  const ensuredRef = useRef(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const resolveIdentity = () => {
      const storedEmail =
        typeof window !== "undefined"
          ? window.localStorage.getItem("deinsa_lap_current_user_email") || ""
          : "";
      const fbEmail = auth.currentUser?.email || "";
      const profileEmail = profile.email || "";
      const bestEmail = (fbEmail || storedEmail || profileEmail).trim().toLowerCase();

      const fullName = getFullName(profile).trim();
      const bestName =
        (auth.currentUser?.displayName || "").trim() ||
        (fullName && fullName !== "Usuario Deinsa" ? fullName : "") ||
        (bestEmail ? bestEmail.split("@")[0] : "Pasante");

      setResolvedEmail(bestEmail);
      setResolvedName(bestName);
      return { bestEmail, bestName };
    };

    const syncChat = () => {
      const { bestEmail, bestName } = resolveIdentity();
      const curr = AdminStateService.getCurrentPasante(bestEmail);

      if (
        AdminStateService.hasSyncedFromServer() &&
        !curr &&
        bestEmail &&
        bestEmail !== "pasante@deinsaglobal.com" &&
        !AdminStateService.getLeaders().some(
          (l) => l.email.toLowerCase() === bestEmail
        ) &&
        !ensuredRef.current
      ) {
        ensuredRef.current = true;
        AdminStateService.registerNewPasante(bestName, bestEmail);
      }

      setPasante(curr);
      setMessages(AdminStateService.getChatMessages());
    };

    syncChat();
    const { bestEmail } = resolveIdentity();
    if (bestEmail) {
      AdminStateService.pingPasantePresence(bestEmail);
    }
    return AdminStateService.subscribeLiveState(syncChat, 1500);
  }, [profile]);

  const myEmail = (pasante?.email || resolvedEmail || "").toLowerCase();
  const myId = pasante?.id || "";

  const threadMessages = useMemo(() => {
    if (!myId && !myEmail) return [];
    const seen = new Set<string>();
    return messages.filter((m) => {
      if (!m?.id || seen.has(m.id)) return false;
      const sEmail = (m.senderEmail || "").toLowerCase();
      const rEmail = (m.receiverEmail || "").toLowerCase();
      const matches =
        (Boolean(myId) && (m.senderId === myId || m.receiverId === myId)) ||
        (Boolean(myEmail) && (sEmail === myEmail || rEmail === myEmail));
      if (!matches) return false;
      seen.add(m.id);
      return true;
    });
  }, [messages, myId, myEmail]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [threadMessages.length]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    if (!myId && !myEmail) return;

    AdminStateService.sendChatMessage({
      senderId: myId || myEmail,
      senderEmail: myEmail,
      senderName: pasante?.name || resolvedName || "Pasante",
      senderRole: "pasante",
      receiverId: "lider-carlos",
      receiverEmail: "supervisor@gmail.com",
      receiverName: "Supervisor de Departamento",
      message: text,
    });

    setDraft("");
    setMessages(AdminStateService.getChatMessages());
  };

  const isPendingDept =
    !isSuperAdminPreview &&
    (!pasante ||
      pasante.status === "pendiente_departamento" ||
      pasante.department === "Sin asignar");

  return (
    <div className="mx-auto flex h-[calc(100vh-140px)] max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#EAE5DB] bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAE5DB] bg-[#FAF7F2] px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#111827] text-white font-bold shadow-xs">
            S
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-extrabold text-[#121316]">
                Canal directo con Supervisor
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                En vivo
              </span>
            </div>
            <p className="text-xs text-[#6C707A]">
              {isPendingDept
                ? "Puedes escribirle mientras el supervisor revisa tu departamento."
                : `Departamento: ${pasante?.department} · Respuestas en tiempo real`}
            </p>
          </div>
        </div>

        <div className="text-right">
          <p className="text-xs font-bold text-[#121316]">
            {pasante?.name || resolvedName}
          </p>
          <p className="text-[11px] text-[#6C707A]">{myEmail || "Conectando cuenta..."}</p>
        </div>
      </div>

      {isPendingDept && (
        <div className="flex items-center gap-2.5 border-b border-amber-200 bg-amber-50 px-6 py-2.5 text-xs text-amber-900">
          <MaterialIcon name="shield" size={16} className="shrink-0 text-amber-600" />
          <span>
            Tu cuenta aparece automáticamente en la bandeja del supervisor. Puedes enviar un mensaje para presentarte.
          </span>
        </div>
      )}

      <div className="flex-1 overflow-y-auto bg-[#FAF8F5]/60 p-6 space-y-4">
        {threadMessages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFF4EE] text-[#FF5400]">
              <MaterialIcon name="chat" size={26} />
            </div>
            <h2 className="mt-4 text-base font-bold text-[#121316]">
              Sin mensajes todavía
            </h2>
            <p className="mt-1 max-w-sm text-xs text-[#6C707A]">
              Escribe tu primera consulta o saludo para tu supervisor. El mensaje aparecerá en vivo en su panel de chat.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {[
                "Hola Supervisor, ya me registré y quedo atento a la asignación.",
                "¿Qué módulo debo priorizar esta semana?",
              ].map((quick) => (
                <button
                  key={quick}
                  type="button"
                  onClick={() => setDraft(quick)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE5DB] bg-white px-3.5 py-1.5 text-xs font-medium text-[#121316] hover:border-[#FF5400]"
                >
                  <MaterialIcon name="auto_awesome" size={14} className="text-[#FF5400]" />
                  {quick}
                </button>
              ))}
            </div>
          </div>
        ) : (
          threadMessages.map((msg) => {
            const isMine =
              msg.senderRole === "pasante" ||
              (myEmail && msg.senderEmail?.toLowerCase() === myEmail) ||
              (myId && msg.senderId === myId);

            return (
              <div
                key={msg.id}
                className={`flex ${isMine ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[78%] rounded-2xl px-4 py-3 text-sm shadow-xs ${
                    isMine
                      ? "bg-[#111827] text-white rounded-br-sm"
                      : "border border-[#EAE5DB] bg-white text-[#121316] rounded-bl-sm"
                  }`}
                >
                  <p className="text-[10px] font-bold uppercase tracking-wider opacity-70 mb-1">
                    {isMine ? "Tú" : msg.senderName || "Supervisor"}
                  </p>
                  <p className="whitespace-pre-wrap leading-relaxed">{msg.message}</p>
                  <div className="mt-1.5 flex items-center justify-end gap-1 text-[10px] opacity-70">
                    <span>{msg.timestamp}</span>
                    {isMine && <MaterialIcon name="done_all" size={13} className="text-[#FF5400]" />}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={handleSend}
        className="flex items-center gap-3 border-t border-[#EAE5DB] bg-white p-4"
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Escribe un mensaje en vivo para tu supervisor..."
          className="flex-1 rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2] px-4 py-3 text-sm text-[#121316] outline-none focus:border-[#FF5400]"
        />
        <button
          type="submit"
          disabled={!draft.trim() || (!myId && !myEmail)}
          className="inline-flex items-center gap-2 rounded-2xl bg-[#FF5400] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#e64a00] disabled:opacity-40 cursor-pointer"
        >
          <MaterialIcon name="send" size={16} />
          Enviar
        </button>
      </form>
    </div>
  );
}
