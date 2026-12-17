"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";
import { useLiderSession } from "@/src/components/lider/LiderShell";
import { AdminStateService } from "@/src/services/adminStateService";
import type { ChatMessage, PasanteUser } from "@/src/services/adminTypes";

type ChatFilter = "Todos" | "Mi departamento" | "Sin asignar";

export default function LiderChatPage() {
  const { sessionEmail, leaderRecord, leaderDept, isAllDepartments } =
    useLiderSession();
  const [pasantes, setPasantes] = useState<PasanteUser[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [targetAssignDept, setTargetAssignDept] = useState<string>("Plaza Digital");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [filter, setFilter] = useState<ChatFilter>("Todos");
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const messagesScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const params =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search)
        : null;
    const requestedId = params?.get("pasanteId");

    const sync = () => {
      const allPasantes = AdminStateService.getPasantes();
      const allMsgs = AdminStateService.getChatMessages();
      const depts = AdminStateService.getDepartments().filter(
        (d) => d !== "Sin asignar"
      );

      setPasantes(allPasantes);
      setMessages(allMsgs);
      setDepartments(depts);
      if (depts.length > 0) {
        setTargetAssignDept((prev) => (depts.includes(prev) ? prev : depts[0]));
      }

      setSelectedId((prev) => {
        const eligible = isAllDepartments
          ? allPasantes
          : allPasantes.filter((p) => {
              const isMine =
                p.department === leaderDept &&
                p.status !== "pendiente_departamento";
              const isPending =
                p.status === "pendiente_departamento" ||
                p.department === "Sin asignar";
              return isMine || isPending;
            });
        if (prev && eligible.some((p) => p.id === prev)) return prev;
        if (requestedId && eligible.some((p) => p.id === requestedId)) {
          return requestedId;
        }
        return eligible[0]?.id || "";
      });
    };

    sync();
    return AdminStateService.subscribeLiveState(sync, 1500);
  }, [isAllDepartments, leaderDept]);

  const filteredPasantes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pasantes.filter((p) => {
      const isMine = isAllDepartments
        ? p.department !== "Sin asignar" && p.status !== "pendiente_departamento"
        : p.department === leaderDept && p.status !== "pendiente_departamento";
      const isPending =
        p.status === "pendiente_departamento" || p.department === "Sin asignar";

      if (!isAllDepartments && !isMine && !isPending) return false;
      if (filter === "Mi departamento" && !isMine) return false;
      if (filter === "Sin asignar" && !isPending) return false;

      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) || p.email.toLowerCase().includes(q)
      );
    });
  }, [filter, isAllDepartments, leaderDept, pasantes, search]);

  const selectedPasante = useMemo(
    () =>
      pasantes.find((p) => p.id === selectedId) ?? filteredPasantes[0] ?? null,
    [filteredPasantes, pasantes, selectedId],
  );

  const messageBelongsToPasante = (m: ChatMessage, p: PasanteUser) => {
    const pid = p.id;
    const pemail = p.email.trim().toLowerCase();
    const sEmail = (m.senderEmail || "").trim().toLowerCase();
    const rEmail = (m.receiverEmail || "").trim().toLowerCase();
    return (
      (Boolean(pid) && (m.senderId === pid || m.receiverId === pid)) ||
      (Boolean(pemail) && (sEmail === pemail || rEmail === pemail))
    );
  };

  const conversation = useMemo(() => {
    if (!selectedPasante) return [];
    const seen = new Set<string>();
    return messages.filter((m) => {
      if (!m?.id || seen.has(m.id)) return false;
      if (!messageBelongsToPasante(m, selectedPasante)) return false;
      seen.add(m.id);
      return true;
    });
  }, [messages, selectedPasante]);

  useEffect(() => {
    const el = messagesScrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [conversation.length, selectedPasante?.id]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !selectedPasante) return;

    const myLeaderEmail = (sessionEmail || leaderRecord?.email || "").trim().toLowerCase();
    const myLeaderId = leaderRecord?.id || "";

    AdminStateService.sendChatMessage({
      senderId: myLeaderId || myLeaderEmail || "lider-carlos",
      senderEmail: myLeaderEmail || "supervisor@gmail.com",
      senderName: leaderRecord?.name
        ? `${leaderRecord.name} · ${leaderDept}`
        : `Supervisor · ${leaderDept}`,
      senderRole: "lider",
      receiverId: selectedPasante.id,
      receiverEmail: selectedPasante.email,
      receiverName: selectedPasante.name,
      message: text,
    });

    setDraft("");
    setMessages(AdminStateService.getChatMessages());
  };

  const handleSelectPasante = (p: PasanteUser) => {
    setSelectedId(p.id);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 border-b border-[#E5DDD5] pb-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#FF5400]">
            Comunicación Directa · {leaderDept}
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#111827]">
            Chat en vivo con Pasantes
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Conversa en tiempo real tanto con tus pasantes asignados como con personas recién registradas.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-[#10B981]/30 bg-[#ECFDF5] px-4 py-1.5 text-xs font-bold text-[#047857]">
          <span className="h-2 w-2 rounded-full bg-[#10B981] animate-pulse" />
          EN VIVO · {filteredPasantes.length} personas
        </span>
      </div>

      <div className="grid h-[calc(100vh-220px)] min-h-[540px] max-h-[760px] grid-cols-1 grid-rows-[minmax(0,240px)_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] overflow-hidden rounded-3xl border border-[#E5DDD5] bg-white shadow-sm lg:grid-cols-12">
        <aside className="flex min-h-0 h-full flex-col overflow-hidden border-b border-[#E5DDD5] bg-[#FAF8F5] lg:col-span-4 lg:border-b-0 lg:border-r">
          <div className="shrink-0 space-y-3 border-b border-[#E5DDD5] p-4">
            <div className="relative">
              <MaterialIcon
                name="search"
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por nombre o correo..."
                className="w-full rounded-xl border border-[#E5DDD5] bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-[#FF5400]"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(["Todos", "Mi departamento", "Sin asignar"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                    filter === tab
                      ? "bg-[#111827] text-white"
                      : "border border-[#E5DDD5] bg-white text-[#6B7280] hover:text-[#111827]"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-3 space-y-2">
            {filteredPasantes.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D6CFC7] p-6 text-center text-xs text-[#6B7280]">
                No hay usuarios registrados en este filtro todavía.
              </div>
            ) : (
              filteredPasantes.map((p) => {
                const isSelected = selectedPasante?.id === p.id;
                const pMsgs = messages.filter((m) => messageBelongsToPasante(m, p));
                const lastMsg = pMsgs[pMsgs.length - 1];
                const isMine =
                  p.department === leaderDept &&
                  p.status !== "pendiente_departamento";

                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectPasante(p)}
                    className={`w-full rounded-2xl border p-3 text-left transition ${
                      isSelected
                        ? "border-[#FF5400] bg-white shadow-sm"
                        : "border-transparent bg-white/60 hover:bg-white hover:border-[#E5DDD5]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`h-2 w-2 rounded-full ${
                              p.connectedToday ? "bg-[#10B981]" : "bg-[#D1D5DB]"
                            }`}
                          />
                          <p className="truncate text-sm font-bold text-[#111827]">
                            {p.name}
                          </p>
                        </div>
                        <p className="truncate text-[11px] text-[#6B7280]">{p.email}</p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          isMine
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {isMine ? "Asignado" : p.department}
                      </span>
                    </div>

                    {lastMsg && (
                      <p className="mt-2 truncate text-[11px] text-[#4B5563]">
                        {lastMsg.senderRole === "lider" ? "Tú: " : ""}
                        {lastMsg.message}
                      </p>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <section className="flex min-h-0 h-full flex-col overflow-hidden bg-white lg:col-span-8">
          {!selectedPasante ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <MaterialIcon name="chat" size={36} className="text-[#FF5400]" />
              <h2 className="mt-3 text-base font-bold text-[#111827]">
                Selecciona un usuario para chatear en vivo
              </h2>
              <p className="mt-1 max-w-sm text-xs text-[#6B7280]">
                Cada persona que se registre en la plataforma aparecerá automáticamente en la lista de la izquierda.
              </p>
            </div>
          ) : (
            <>
              <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DDD5] px-6 py-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-extrabold text-[#111827]">
                      {selectedPasante.name}
                    </h2>
                    {selectedPasante.department === leaderDept &&
                    selectedPasante.status !== "pendiente_departamento" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                        <MaterialIcon name="check_circle" size={12} />
                        {leaderDept}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-700">
                        <MaterialIcon name="schedule" size={12} />
                        {selectedPasante.department}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#6B7280]">
                    {selectedPasante.email} · Avance actual: {selectedPasante.overallPercent}%
                  </p>
                </div>

                {(isAllDepartments
                  ? selectedPasante.status === "pendiente_departamento" ||
                    selectedPasante.department === "Sin asignar"
                  : selectedPasante.department !== leaderDept) && (
                  <div className="flex flex-wrap items-center gap-2">
                    {isAllDepartments && (
                      <select
                        value={targetAssignDept}
                        onChange={(e) => setTargetAssignDept(e.target.value)}
                        className="rounded-full border border-[#E5DDD5] bg-white px-3 py-1.5 text-xs font-bold text-[#111827] outline-none"
                      >
                        {departments.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        AdminStateService.acceptPasanteToDepartment(
                          selectedPasante.id,
                          isAllDepartments ? targetAssignDept : leaderDept,
                          "Plataforma Onboarding",
                          selectedPasante.email,
                          isAllDepartments
                        )
                      }
                      className="rounded-full bg-[#10B981] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#059669] cursor-pointer"
                    >
                      Aceptar en {isAllDepartments ? targetAssignDept : leaderDept}
                    </button>
                  </div>
                )}
              </div>

              <div
                ref={messagesScrollRef}
                className="min-h-0 flex-1 overflow-y-auto bg-[#FAF8F5]/60 p-6 space-y-4"
              >
                {conversation.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <p className="text-sm font-bold text-[#111827]">
                      Inicia la conversación con {selectedPasante.name}
                    </p>
                    <p className="mt-1 text-xs text-[#6B7280]">
                      Tus mensajes llegarán en vivo a su bandeja en /dashboard/chat.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft(
                          `Hola ${selectedPasante.name}, bienvenido al equipo de ${leaderDept}. ¿Cómo vas con tu primer módulo?`,
                        )
                      }
                      className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#E5DDD5] bg-white px-4 py-1.5 text-xs font-semibold text-[#111827] hover:border-[#FF5400] cursor-pointer"
                    >
                      <MaterialIcon name="auto_awesome" size={14} className="text-[#FF5400]" />
                      Usar mensaje de bienvenida
                    </button>
                  </div>
                ) : (
                  conversation.map((msg) => {
                    const isSupervisor = msg.senderRole === "lider" || msg.senderRole === "superadmin";
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isSupervisor ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[78%] rounded-2xl px-4 py-3 text-sm shadow-xs ${
                            isSupervisor
                              ? "bg-[#111827] text-white rounded-br-sm"
                              : "border border-[#E5DDD5] bg-white text-[#111827] rounded-bl-sm"
                          }`}
                        >
                          <p className="mb-1 text-[10px] font-bold uppercase tracking-wider opacity-70">
                            {isSupervisor
                              ? msg.senderEmail?.toLowerCase() ===
                                (sessionEmail || leaderRecord?.email || "").trim().toLowerCase()
                                ? `Tú (${leaderRecord?.name || "Líder"})`
                                : msg.senderName || "Líder"
                              : msg.senderName}
                          </p>
                          <p className="whitespace-pre-wrap leading-relaxed">{msg.message}</p>
                          <p className="mt-1.5 text-right text-[10px] opacity-60">
                            {msg.timestamp}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form
                onSubmit={handleSend}
                className="shrink-0 flex items-center gap-3 border-t border-[#E5DDD5] bg-white p-4"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Escribir mensaje en vivo a ${selectedPasante.name}...`}
                  className="flex-1 rounded-2xl border border-[#E5DDD5] bg-[#FAF8F5] px-4 py-3 text-sm text-[#111827] outline-none focus:border-[#FF5400]"
                />
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#FF5400] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#e64a00] disabled:opacity-40 cursor-pointer"
                >
                  <MaterialIcon name="send" size={16} />
                  Enviar
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
