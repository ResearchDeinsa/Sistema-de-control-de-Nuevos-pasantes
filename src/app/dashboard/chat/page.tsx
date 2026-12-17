"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import { AdminStateService } from "@/src/services/adminStateService";
import {
  isAllDepartmentsSector,
  type ChatMessage,
  type LeaderUser,
  type PasanteUser,
} from "@/src/services/adminTypes";
import { useDashboard } from "@/src/components/dashboard/DashboardProvider";
import { getFullName } from "@/src/services/profileService";
import { auth } from "@/src/lib/firebase/config";

export default function PasanteChatPage() {
  const { profile, isSuperAdminPreview } = useDashboard();
  const [pasante, setPasante] = useState<PasanteUser | null>(null);
  const [leaders, setLeaders] = useState<LeaderUser[]>([]);
  const [selectedLeaderId, setSelectedLeaderId] = useState<string>("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [resolvedEmail, setResolvedEmail] = useState("");
  const [resolvedName, setResolvedName] = useState("");
  const ensuredRef = useRef(false);
  const messagesScrollRef = useRef<HTMLDivElement>(null);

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
      setLeaders(AdminStateService.getLeaders());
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
  const myDept = pasante?.department || "";

  const isPendingDept =
    !isSuperAdminPreview &&
    (!pasante ||
      pasante.status === "pendiente_departamento" ||
      pasante.department === "Sin asignar");

  // Solo líderes activos reales asignados al departamento del pasante (o supervisor general)
  const departmentLeaders = useMemo(() => {
    const active = leaders.filter((l) => l.status === "activo" && l.sector !== "Sin asignar");
    if (isSuperAdminPreview) {
      return active;
    }
    if (!myDept || myDept === "Sin asignar") return [];
    const matching = active.filter(
      (l) => l.sector === myDept || isAllDepartmentsSector(l.sector)
    );
    return [...matching].sort((a, b) => {
      const aDedicated = a.sector === myDept ? 0 : 1;
      const bDedicated = b.sector === myDept ? 0 : 1;
      if (aDedicated !== bDedicated) return aDedicated - bDedicated;
      return a.name.localeCompare(b.name);
    });
  }, [isSuperAdminPreview, leaders, myDept]);

  const dedicatedDeptLeaders = useMemo(
    () => departmentLeaders.filter((l) => l.sector === myDept),
    [departmentLeaders, myDept]
  );

  const selectedLeader = useMemo(() => {
    if (selectedLeaderId) {
      const found = departmentLeaders.find((l) => l.id === selectedLeaderId);
      if (found) return found;
    }
    return departmentLeaders[0] || null;
  }, [departmentLeaders, selectedLeaderId]);

  const messageMatchesLeader = (m: ChatMessage, leader: LeaderUser) => {
    const lEmail = leader.email.trim().toLowerCase();
    const lId = leader.id;
    const sEmail = (m.senderEmail || "").trim().toLowerCase();
    const rEmail = (m.receiverEmail || "").trim().toLowerCase();
    if (
      sEmail === lEmail ||
      rEmail === lEmail ||
      m.senderId === lId ||
      m.receiverId === lId
    ) {
      return true;
    }
    // Compatibilidad con mensajes enviados al supervisor global o desde Super Admin
    if (
      isAllDepartmentsSector(leader.sector) &&
      (m.receiverId === "lider-carlos" ||
        sEmail === "superadmin@gmail.com" ||
        rEmail === "superadmin@gmail.com" ||
        m.senderRole === "superadmin")
    ) {
      return true;
    }
    return false;
  };

  const threadMessages = useMemo(() => {
    if ((!myId && !myEmail) || !selectedLeader) return [];
    const seen = new Set<string>();
    return messages.filter((m) => {
      if (!m?.id || seen.has(m.id)) return false;
      const sEmail = (m.senderEmail || "").toLowerCase();
      const rEmail = (m.receiverEmail || "").toLowerCase();
      const involvesMe =
        (Boolean(myId) && (m.senderId === myId || m.receiverId === myId)) ||
        (Boolean(myEmail) && (sEmail === myEmail || rEmail === myEmail));
      if (!involvesMe) return false;
      if (!messageMatchesLeader(m, selectedLeader)) return false;
      seen.add(m.id);
      return true;
    });
  }, [messages, myId, myEmail, selectedLeader]);

  useEffect(() => {
    const el = messagesScrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [threadMessages.length, selectedLeader?.id]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !selectedLeader) return;
    if (!myId && !myEmail) return;

    AdminStateService.sendChatMessage({
      senderId: myId || myEmail,
      senderEmail: myEmail,
      senderName: pasante?.name || resolvedName || "Pasante",
      senderRole: "pasante",
      receiverId: selectedLeader.id,
      receiverEmail: selectedLeader.email,
      receiverName: selectedLeader.name,
      message: text,
    });

    setDraft("");
    setMessages(AdminStateService.getChatMessages());
  };

  if (isPendingDept) {
    return (
      <div className="mx-auto max-w-xl my-12 rounded-3xl border-2 border-dashed border-[#F05A28]/40 bg-white p-8 text-center space-y-4 shadow-sm">
        <div className="flex h-14 w-14 mx-auto items-center justify-center rounded-2xl bg-[#F05A28] text-white shadow-md">
          <MaterialIcon name="lock" size={28} />
        </div>
        <h2 className="text-xl font-black text-[#121316]">
          Chat bloqueado hasta asignación de departamento
        </h2>
        <p className="text-xs text-neutral-600 leading-relaxed">
          Cuando el líder de tu departamento acepte tu cuenta, aquí aparecerán automáticamente los líderes asignados de tu área.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto flex h-[calc(100vh-140px)] max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#EAE5DB] bg-white shadow-sm">
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-b border-[#EAE5DB] bg-[#FAF7F2] px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#111827] text-white font-bold shadow-xs">
            {(selectedLeader?.name || "L").charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-extrabold text-[#121316]">
                {selectedLeader
                  ? `Chat con ${selectedLeader.name}`
                  : `Líderes de ${myDept}`}
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                En vivo
              </span>
            </div>
            <p className="text-xs text-[#6C707A]">
              Departamento: <strong className="text-[#121316]">{myDept || "Todos"}</strong> ·{" "}
              {dedicatedDeptLeaders.length > 0
                ? `${dedicatedDeptLeaders.length} líder${dedicatedDeptLeaders.length > 1 ? "es" : ""} asignado${dedicatedDeptLeaders.length > 1 ? "s" : ""} del área`
                : "Supervisión general activa"}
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

      {/* Selector de líderes reales del departamento (1, 2, 3 o más) */}
      <div className="shrink-0 flex flex-wrap items-center gap-2 border-b border-[#EAE5DB] bg-white px-6 py-2.5">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#6C707A]">
          Líderes disponibles:
        </span>
        {departmentLeaders.length === 0 ? (
          <span className="text-xs text-amber-700 font-semibold">
            Aún no hay líderes asignados para {myDept}.
          </span>
        ) : (
          departmentLeaders.map((leader) => {
            const active = selectedLeader?.id === leader.id;
            const count = messages.filter((m) => {
              const sEmail = (m.senderEmail || "").toLowerCase();
              const rEmail = (m.receiverEmail || "").toLowerCase();
              const involvesMe =
                (Boolean(myId) && (m.senderId === myId || m.receiverId === myId)) ||
                (Boolean(myEmail) && (sEmail === myEmail || rEmail === myEmail));
              return involvesMe && messageMatchesLeader(m, leader);
            }).length;

            return (
              <button
                key={leader.id}
                type="button"
                onClick={() => setSelectedLeaderId(leader.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  active
                    ? "bg-[#111827] text-white shadow-xs"
                    : "border border-[#EAE5DB] bg-[#FAF7F2] text-[#121316] hover:border-[#FF5400]"
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span>{leader.name}</span>
                <span className={`text-[10px] ${active ? "text-white/75" : "text-[#6C707A]"}`}>
                  ({isAllDepartmentsSector(leader.sector) ? "General" : leader.sector})
                </span>
                {count > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      active ? "bg-[#F05A28] text-white" : "bg-white text-[#121316]"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>

      <div
        ref={messagesScrollRef}
        className="min-h-0 flex-1 overflow-y-auto bg-[#FAF8F5]/60 p-6 space-y-4"
      >
        {!selectedLeader ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <MaterialIcon name="group" size={32} className="text-[#F05A28]" />
            <h2 className="mt-3 text-base font-bold text-[#121316]">
              Sin líderes activos disponibles
            </h2>
            <p className="mt-1 max-w-sm text-xs text-[#6C707A]">
              Cuando un líder sea habilitado en {myDept}, aparecerá automáticamente aquí para conversar en vivo.
            </p>
          </div>
        ) : threadMessages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFF4EE] text-[#FF5400]">
              <MaterialIcon name="chat" size={26} />
            </div>
            <h2 className="mt-4 text-base font-bold text-[#121316]">
              Conversación con {selectedLeader.name}
            </h2>
            <p className="mt-1 max-w-sm text-xs text-[#6C707A]">
              Escribe tu mensaje para {selectedLeader.name} ({selectedLeader.sector}). Llegará en tiempo real a su bandeja.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {[
                `Hola ${selectedLeader.name}, ya estoy asignado a ${myDept}.`,
                "¿Qué actividad o módulo priorizamos hoy?",
              ].map((quick) => (
                <button
                  key={quick}
                  type="button"
                  onClick={() => setDraft(quick)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE5DB] bg-white px-3.5 py-1.5 text-xs font-medium text-[#121316] hover:border-[#FF5400] cursor-pointer"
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
                    {isMine ? "Tú" : msg.senderName || selectedLeader.name}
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
      </div>

      <form
        onSubmit={handleSend}
        className="shrink-0 flex items-center gap-3 border-t border-[#EAE5DB] bg-white p-4"
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          disabled={!selectedLeader}
          placeholder={
            selectedLeader
              ? `Escribe un mensaje en vivo para ${selectedLeader.name}...`
              : "Esperando líder asignado..."
          }
          className="flex-1 rounded-2xl border border-[#EAE5DB] bg-[#FAF7F2] px-4 py-3 text-sm text-[#121316] outline-none focus:border-[#FF5400] disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={!draft.trim() || !selectedLeader || (!myId && !myEmail)}
          className="inline-flex items-center gap-2 rounded-2xl bg-[#FF5400] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#e64a00] disabled:opacity-40 cursor-pointer"
        >
          <MaterialIcon name="send" size={16} />
          Enviar
        </button>
      </form>
    </div>
  );
}
