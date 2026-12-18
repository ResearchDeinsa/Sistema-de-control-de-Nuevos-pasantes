"use client";

import Image from "next/image";
import { onAuthStateChanged } from "firebase/auth";
import {
  FormEvent,
  PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import { usePlatformAppearance } from "@/src/components/shared/PlatformAppearanceProvider";
import { auth } from "@/src/lib/firebase/config";
import { isAllDepartmentsSector } from "@/src/services/adminTypes";

type Role = "pasante" | "lider" | "superadmin";
type MessageKind = "text" | "image" | "file" | "audio" | "poll" | "event";
type ViewMode = "conversations" | "contacts" | "department";

interface Contact {
  email: string;
  name: string;
  role: Role;
  department: string;
  status: string;
}

interface Attachment {
  path: string;
  name: string;
  mimeType: string;
  size: number;
  url?: string;
}

interface Conversation {
  id: string;
  kind: "direct" | "group" | "department" | "self";
  title: string;
  department: string | null;
  created_by: string;
  updated_at: string;
  members: Array<{
    user_email: string;
    display_name: string;
    role: Role;
    is_admin: boolean;
  }>;
  unreadCount: number;
  lastMessage: {
    id: string;
    body: string;
    senderName: string;
    senderEmail: string;
    createdAt: string;
  } | null;
}

interface WebChatMessage {
  id: string;
  conversation_id: string;
  sender_email: string;
  sender_name: string;
  sender_role: Role;
  kind: MessageKind;
  body: string;
  payload: Record<string, unknown>;
  pinned: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

function MaterialIcon({
  name,
  className = "",
  filled = false,
  size = 20,
  ariaHidden = true,
}: {
  name: string;
  className?: string;
  filled?: boolean;
  size?: number;
  ariaHidden?: boolean;
}) {
  return (
    <span
      aria-hidden={ariaHidden}
      className={`material-symbols-outlined inline-block shrink-0 leading-none ${className}`}
      style={{
        fontSize: size,
        fontVariationSettings: filled
          ? "'FILL' 1, 'wght' 500, 'GRAD' 0, 'opsz' 24"
          : "'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24",
      }}
    >
      {name}
    </span>
  );
}

interface PollOption {
  id: string;
  label: string;
}

interface Overview {
  actor: Contact & { id: string };
  contacts: Contact[];
  departments: string[];
  conversations: Conversation[];
}

interface ConversationView {
  conversation: Omit<Conversation, "members" | "unreadCount" | "lastMessage"> &
    Partial<Pick<Conversation, "members" | "unreadCount" | "lastMessage">>;
  membership: { is_admin: boolean };
  members: Conversation["members"];
  messages: WebChatMessage[];
  votes: Array<{
    message_id: string;
    voter_email: string;
    option_id: string;
  }>;
}

interface WebChatClientProps {
  presentation?: "floating" | "page";
}

const POSITION_KEY = "deinsa_webchat_position_v1";
const DRAFTS_KEY = "deinsa_webchat_drafts_v1";
const SOUND_KEY = "deinsa_webchat_sound_enabled_v1";

function playKawaiiMeow(context: AudioContext): void {
  const startAt = context.currentTime + 0.02;
  const oscillator = context.createOscillator();
  const overtone = context.createOscillator();
  const filter = context.createBiquadFilter();
  const volume = context.createGain();
  const overtoneVolume = context.createGain();

  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(640, startAt);
  oscillator.frequency.exponentialRampToValueAtTime(1040, startAt + 0.12);
  oscillator.frequency.exponentialRampToValueAtTime(700, startAt + 0.4);
  overtone.type = "sine";
  overtone.frequency.setValueAtTime(1180, startAt);
  overtone.frequency.exponentialRampToValueAtTime(850, startAt + 0.4);
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(2200, startAt);
  volume.gain.setValueAtTime(0.0001, startAt);
  volume.gain.exponentialRampToValueAtTime(0.78, startAt + 0.035);
  volume.gain.setValueAtTime(0.72, startAt + 0.14);
  volume.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.43);
  overtoneVolume.gain.setValueAtTime(0.0001, startAt);
  overtoneVolume.gain.exponentialRampToValueAtTime(0.12, startAt + 0.05);
  overtoneVolume.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.32);
  oscillator.connect(filter);
  filter.connect(volume);
  volume.connect(context.destination);
  overtone.connect(overtoneVolume);
  overtoneVolume.connect(context.destination);
  oscillator.start(startAt);
  overtone.start(startAt);
  oscillator.stop(startAt + 0.45);
  overtone.stop(startAt + 0.34);
}

async function requestApi<T>(
  path: string,
  token: string | null,
  init?: RequestInit,
): Promise<T> {
  const headers = new Headers(init?.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init?.body && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(path, {
    ...init,
    headers,
    credentials: "same-origin",
    cache: "no-store",
  });
  const result = (await response.json().catch(() => ({}))) as
    | T
    | { error?: string };
  if (!response.ok) {
    const message =
      typeof result === "object" &&
      result !== null &&
      "error" in result &&
      typeof result.error === "string"
        ? result.error
        : "No se pudo completar la operación.";
    throw new Error(message);
  }
  return result as T;
}

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("es-CR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getLocalDateTime() {
  const date = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return {
    date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getAttachments(message: WebChatMessage): Attachment[] {
  const attachments = message.payload.attachments;
  if (!Array.isArray(attachments)) return [];
  return attachments.filter(
    (item): item is Attachment =>
      isRecord(item) &&
      typeof item.path === "string" &&
      typeof item.name === "string" &&
      typeof item.mimeType === "string" &&
      typeof item.size === "number",
  );
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function roleLabel(role: Role): string {
  if (role === "lider") return "Líder";
  if (role === "superadmin") return "Super Admin";
  return "Pasante";
}

export default function WebChatClient({
  presentation = "floating",
}: WebChatClientProps) {
  const pathname = usePathname();
  const { appearanceTheme } = usePlatformAppearance();
  const isDark = appearanceTheme === "dark";
  const isPage = presentation === "page";
  const isAdminRoute =
    pathname.startsWith("/lider") || pathname.startsWith("/superadmin");
  const [token, setToken] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [room, setRoom] = useState<ConversationView | null>(null);
  const [activeId, setActiveId] = useState("");
  const [view, setView] = useState<ViewMode>("conversations");
  const [open, setOpen] = useState(isPage);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [showConversationMenu, setShowConversationMenu] = useState(false);
  const [showAttachmentMenu, setShowAttachmentMenu] = useState(false);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [showPoll, setShowPoll] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupMembers, setGroupMembers] = useState<string[]>([]);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState(["", ""]);
  const [eventTitle, setEventTitle] = useState("");
  const [eventDescription, setEventDescription] = useState("");
  const [eventDate, setEventDate] = useState(getLocalDateTime().date);
  const [eventTime, setEventTime] = useState(getLocalDateTime().time);
  const [eventType, setEventType] = useState<"actividad" | "reunion">("reunion");
  const [eventLocation, setEventLocation] = useState("");
  const [eventUrl, setEventUrl] = useState("");
  const [groupRename, setGroupRename] = useState("");
  const [addMemberEmail, setAddMemberEmail] = useState("");
  const [contactSearch, setContactSearch] = useState("");
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [notification, setNotification] = useState<{
    conversationId: string;
    title: string;
    body: string;
  } | null>(null);
  const [bubblePosition, setBubblePosition] = useState({ x: 0, y: 0 });
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [positionReady, setPositionReady] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const messageListRef = useRef<HTMLDivElement>(null);
  const textInputRef = useRef<HTMLTextAreaElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordingStreamRef = useRef<MediaStream | null>(null);
  const recordingChunksRef = useRef<Blob[]>([]);
  const overviewRequestInFlightRef = useRef(false);
  const roomRequestInFlightRef = useRef(false);
  const pointerRef = useRef<{
    id: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const previousUnreadRef = useRef(0);
  const seenMessageIdsRef = useRef(new Map<string, string>());
  const overviewInitializedRef = useRef(false);
  const soundEnabledRef = useRef(true);
  const initialPasanteViewSetRef = useRef(false);

  const api = useCallback(
    <T,>(path: string, init?: RequestInit) =>
      requestApi<T>(path, token, init),
    [token],
  );

  useEffect(() => {
    if (isAdminRoute) {
      const timer = window.setTimeout(() => setAuthReady(true), 0);
      return () => window.clearTimeout(timer);
    }
    return onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setToken(null);
        setAuthReady(true);
        return;
      }
      try {
        setToken(await user.getIdToken());
      } catch (tokenError) {
        console.error("No se pudo obtener la sesión de WebChat.", tokenError);
        setError("No se pudo validar tu sesión. Vuelve a ingresar.");
        setToken(null);
      } finally {
        setAuthReady(true);
      }
    });
  }, [isAdminRoute]);

  const loadOverview = useCallback(async () => {
    if (overviewRequestInFlightRef.current) return;
    overviewRequestInFlightRef.current = true;
    try {
      const data = await api<Overview>("/api/webchat");
      if (!initialPasanteViewSetRef.current) {
        initialPasanteViewSetRef.current = true;
        if (
          data.actor.role === "pasante" &&
          data.conversations.every((conversation) => conversation.kind === "self")
        ) {
          setView("contacts");
        }
      }
      const newMessages: Array<{
        conversationId: string;
        title: string;
        body: string;
      }> = [];
      if (overviewInitializedRef.current) {
        for (const conversation of data.conversations) {
          const lastMessage = conversation.lastMessage;
          if (
            lastMessage &&
            seenMessageIdsRef.current.get(conversation.id) !== lastMessage.id &&
            lastMessage.senderEmail !== data.actor.email
          ) {
            newMessages.push({
              conversationId: conversation.id,
              title: conversation.title,
              body: lastMessage.body,
            });
          }
        }
      }
      seenMessageIdsRef.current = new Map(
        data.conversations.flatMap((conversation) =>
          conversation.lastMessage
            ? [[conversation.id, conversation.lastMessage.id] as const]
            : [],
        ),
      );
      overviewInitializedRef.current = true;
      setOverview(data);
      if (newMessages.length > 0) {
        setNotification(newMessages[newMessages.length - 1]);
        const audioContext = audioContextRef.current;
        if (soundEnabledRef.current && audioContext) {
          void audioContext.resume().then(() => {
            if (soundEnabledRef.current) playKawaiiMeow(audioContext);
          }).catch((audioError: unknown) => {
            console.warn("El navegador no permitió reproducir el aviso de WebChat.", audioError);
          });
        }
      }
      setError("");
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "No se pudo cargar WebChat.",
      );
    } finally {
      overviewRequestInFlightRef.current = false;
    }
  }, [api]);

  useEffect(() => {
    const userEmail = overview?.actor.email;
    if (!userEmail) return;
    try {
      const storedValue = window.localStorage.getItem(
        `${SOUND_KEY}_${userEmail}`,
      );
      const enabled = storedValue !== "false";
      soundEnabledRef.current = enabled;
      window.queueMicrotask(() => setSoundEnabled(enabled));
    } catch (storageError) {
      console.error("No se pudo leer la preferencia de sonido de WebChat.", storageError);
    }
  }, [overview?.actor.email]);

  useEffect(() => {
    const unlockAudio = () => {
      if (!window.AudioContext) return;
      try {
        const context = audioContextRef.current || new window.AudioContext();
        audioContextRef.current = context;
        if (context.state === "suspended") {
          void context.resume().catch((audioError: unknown) => {
            console.warn("No se pudo activar el sonido de WebChat.", audioError);
          });
        }
      } catch (audioError) {
        console.warn("No se pudo preparar el sonido de WebChat.", audioError);
      }
    };
    document.addEventListener("pointerdown", unlockAudio, {
      once: true,
      capture: true,
    });
    document.addEventListener("keydown", unlockAudio, {
      once: true,
      capture: true,
    });
    return () => {
      document.removeEventListener("pointerdown", unlockAudio, true);
      document.removeEventListener("keydown", unlockAudio, true);
    };
  }, []);

  const loadRoom = useCallback(
    async (conversationId: string) => {
      if (roomRequestInFlightRef.current) return;
      roomRequestInFlightRef.current = true;
      try {
        const data = await api<ConversationView>(
          `/api/webchat?conversationId=${encodeURIComponent(conversationId)}`,
        );
        setRoom(data);
        setError("");
      } catch (loadError) {
        setError(
          loadError instanceof Error
            ? loadError.message
            : "No se pudo cargar la conversación.",
        );
      } finally {
        roomRequestInFlightRef.current = false;
      }
    },
    [api],
  );

  useEffect(() => {
    if (!authReady) return;
    const initialTimer = window.setTimeout(() => void loadOverview(), 0);
    const interval = window.setInterval(() => {
      void loadOverview();
    }, 4000);
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void loadOverview();
    };
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [authReady, loadOverview]);

  useEffect(() => {
    if (!activeId || (!isPage && !open)) {
      return;
    }
    const initialTimer = window.setTimeout(() => void loadRoom(activeId), 0);
    const interval = window.setInterval(() => {
      void loadRoom(activeId);
    }, 2000);
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void loadRoom(activeId);
    };
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [activeId, isPage, loadRoom, open]);

  useEffect(() => {
    if (!activeId || !overview?.actor.email) return;
    try {
      const key = `${DRAFTS_KEY}_${overview.actor.email}`;
      const saved = JSON.parse(window.localStorage.getItem(key) || "{}") as Record<
        string,
        string
      >;
      window.queueMicrotask(() => setDraft(saved[activeId] || ""));
    } catch (storageError) {
      console.error("No se pudo recuperar el borrador de WebChat.", storageError);
      window.queueMicrotask(() => setDraft(""));
    }
  }, [activeId, overview?.actor.email]);

  useEffect(() => {
    if (!activeId || !overview?.actor.email) return;
    try {
      const key = `${DRAFTS_KEY}_${overview.actor.email}`;
      const saved = JSON.parse(window.localStorage.getItem(key) || "{}") as Record<
        string,
        string
      >;
      saved[activeId] = draft;
      window.localStorage.setItem(key, JSON.stringify(saved));
    } catch (storageError) {
      console.error("No se pudo guardar el borrador de WebChat.", storageError);
      window.queueMicrotask(() =>
        setError("No se pudo guardar el borrador en este navegador."),
      );
    }
  }, [activeId, draft, overview?.actor.email]);

  useEffect(() => {
    if (!positionReady || isPage) return;
    try {
      window.localStorage.setItem(POSITION_KEY, JSON.stringify(bubblePosition));
    } catch (storageError) {
      console.error("No se pudo guardar la posición de WebChat.", storageError);
    }
  }, [bubblePosition, isPage, positionReady]);

  useEffect(() => {
    if (isPage) return;
    const resize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      setViewport({ width, height });
      setBubblePosition((position) => ({
        x: Math.max(8, Math.min(position.x || width - 36, width - 36)),
        y: Math.max(8, Math.min(position.y || height / 2 - 30, height - 68)),
      }));
    };
    try {
      const saved = JSON.parse(
        window.localStorage.getItem(POSITION_KEY) || "null",
      ) as { x?: number; y?: number } | null;
      if (saved && typeof saved.x === "number" && typeof saved.y === "number") {
        const x = saved.x;
        const y = saved.y;
        window.queueMicrotask(() =>
          setBubblePosition({ x, y }),
        );
      } else {
        window.queueMicrotask(() =>
          setBubblePosition({
            x: Math.max(8, window.innerWidth - 36),
            y: Math.max(8, window.innerHeight / 2 - 30),
          }),
        );
      }
    } catch (storageError) {
      console.error("No se pudo leer la posición de WebChat.", storageError);
      window.queueMicrotask(() =>
        setBubblePosition({
          x: Math.max(8, window.innerWidth - 36),
          y: Math.max(8, window.innerHeight / 2 - 30),
        }),
      );
    }
    window.queueMicrotask(() => setPositionReady(true));
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [isPage]);

  useEffect(() => {
    if (!isPage && !open) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
        setShowConversationMenu(false);
        setShowAttachmentMenu(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isPage) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isPage, open]);

  const conversations = useMemo(
    () => overview?.conversations || [],
    [overview?.conversations],
  );
  const contacts = useMemo(
    () => overview?.contacts || [],
    [overview?.contacts],
  );
  const currentConversation =
    conversations.find((conversation) => conversation.id === activeId) ||
    room?.conversation ||
    null;
  const canChooseDepartment =
    overview?.actor.role === "superadmin" ||
    (overview?.actor.role === "lider" &&
      isAllDepartmentsSector(overview.actor.department));
  const unreadTotal = conversations.reduce(
    (total, conversation) => total + conversation.unreadCount,
    0,
  );

  useEffect(() => {
    if (
      isPage ||
      open ||
      unreadTotal <= previousUnreadRef.current ||
      viewport.width === 0 ||
      viewport.height === 0
    ) {
      previousUnreadRef.current = unreadTotal;
      return;
    }
    const corners = [
      { x: 12, y: 12 },
      { x: viewport.width - 36, y: 12 },
      { x: 12, y: viewport.height - 68 },
      { x: viewport.width - 36, y: viewport.height - 68 },
    ];
    const closest = corners.reduce<{
      x: number;
      y: number;
      distance: number;
    }>((best, corner) => {
      const distance = Math.hypot(
        bubblePosition.x - corner.x,
        bubblePosition.y - corner.y,
      );
      return distance < best.distance ? { ...corner, distance } : best;
    }, { ...corners[0], distance: Number.POSITIVE_INFINITY });
    setBubblePosition({ x: closest.x, y: closest.y });
    previousUnreadRef.current = unreadTotal;
  }, [bubblePosition.x, bubblePosition.y, isPage, open, unreadTotal, viewport]);

  useEffect(() => {
    if (messageListRef.current) {
      messageListRef.current.scrollTop = messageListRef.current.scrollHeight;
    }
  }, [room?.messages.length, activeId]);

  const performAction = useCallback(
    async <T,>(action: string, input: Record<string, unknown> = {}) =>
      api<T>("/api/webchat", {
        method: "POST",
        body: JSON.stringify({ action, ...input }),
      }),
    [api],
  );

  const openConversation = async (conversation: Conversation) => {
    setActiveId(conversation.id);
    setView("conversations");
    setShowInfo(false);
    setShowConversationMenu(false);
    setShowAttachmentMenu(false);
    setSearch("");
    setShowSearch(false);
    if (!isPage) setOpen(true);
    await loadRoom(conversation.id);
  };

  const startDirect = async (contact: Contact) => {
    setBusy(true);
    try {
      const result = await performAction<{ conversation: Conversation }>(
        "open-direct",
        { targetEmail: contact.email },
      );
      await loadOverview();
      await openConversation(result.conversation);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "No se pudo abrir el chat.");
    } finally {
      setBusy(false);
    }
  };

  const openSelfChat = async () => {
    setBusy(true);
    try {
      const result = await performAction<{ conversation: Conversation }>(
        "open-self",
      );
      await loadOverview();
      await openConversation(result.conversation);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "No se pudo abrir tu chat personal.");
    } finally {
      setBusy(false);
    }
  };

  const openDepartmentChat = async (department?: string) => {
    setBusy(true);
    try {
      const result = await performAction<{ conversation: Conversation }>(
        "open-department",
        department ? { department } : {},
      );
      await loadOverview();
      await openConversation(result.conversation);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "No se pudo abrir el grupo departamental.");
    } finally {
      setBusy(false);
    }
  };

  const sendMessage = async (
    kind: MessageKind,
    body: string,
    payload: Record<string, unknown> = {},
  ) => {
    if (!activeId) return;
    setBusy(true);
    try {
      await performAction("send-message", {
        conversationId: activeId,
        kind,
        body,
        payload,
      });
      if (kind === "text") setDraft("");
      await Promise.all([loadRoom(activeId), loadOverview()]);
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "No se pudo enviar el mensaje.");
    } finally {
      setBusy(false);
    }
  };

  const handleSendText = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draft.trim();
    if (text) await sendMessage("text", text);
  };

  const uploadFiles = async (
    files: FileList | File[],
    imageOnly = false,
    audioOnly = false,
  ) => {
    if (!activeId) {
      setError("Abre una conversación antes de adjuntar archivos.");
      return;
    }
    const selected = Array.from(files);
    if (selected.length === 0) return;
    setBusy(true);
    setError("");
    try {
      const uploaded: Attachment[] = [];
      for (const file of selected.slice(0, 10)) {
        const formData = new FormData();
        formData.set("conversationId", activeId);
        formData.set("file", file);
        const result = await api<{ attachment: Attachment }>(
          "/api/webchat/attachments",
          { method: "POST", body: formData },
        );
        uploaded.push(result.attachment);
      }
      const kind: MessageKind = audioOnly
        ? "audio"
        : imageOnly || uploaded.every((item) => item.mimeType.startsWith("image/"))
          ? "image"
          : "file";
      await sendMessage(
        kind,
        kind === "image" ? "Imagen" : uploaded.length === 1 ? uploaded[0].name : "Archivos adjuntos",
        { attachments: uploaded },
      );
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "No se pudieron adjuntar los archivos.");
    } finally {
      setBusy(false);
      if (imageInputRef.current) imageInputRef.current.value = "";
      if (fileInputRef.current) fileInputRef.current.value = "";
      if (cameraInputRef.current) cameraInputRef.current.value = "";
    }
  };

  const startVoiceNote = async () => {
    if (!activeId) {
      setError("Abre una conversación antes de grabar una nota de voz.");
      return;
    }
    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setError("Este navegador no permite grabar notas de voz.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recordingStreamRef.current = stream;
      recordingChunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) recordingChunksRef.current.push(event.data);
      };
      recorder.onstop = async () => {
        const blob = new Blob(recordingChunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        stream.getTracks().forEach((track) => track.stop());
        recordingStreamRef.current = null;
        if (blob.size > 0) {
          const voiceFile = new File([blob], "nota-de-voz.webm", {
            type: blob.type || "audio/webm",
          });
          await uploadFiles([voiceFile], false, true);
        }
      };
      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
      setError("");
    } catch (recordingError) {
      recordingStreamRef.current?.getTracks().forEach((track) => track.stop());
      recordingStreamRef.current = null;
      setError(
        recordingError instanceof Error
          ? `No se pudo iniciar el micrófono: ${recordingError.message}`
          : "No se pudo iniciar el micrófono.",
      );
    }
  };

  const createGroup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    try {
      const result = await performAction<{ conversation: Conversation }>(
        "create-group",
        { title: groupName, memberEmails: groupMembers },
      );
      setShowCreateGroup(false);
      setGroupName("");
      setGroupMembers([]);
      await loadOverview();
      await openConversation(result.conversation);
    } catch (groupError) {
      setError(groupError instanceof Error ? groupError.message : "No se pudo crear el grupo.");
    } finally {
      setBusy(false);
    }
  };

  const createPoll = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const options = pollOptions
      .map((label) => label.trim())
      .filter(Boolean)
      .map((label) => ({ id: crypto.randomUUID(), label }));
    setShowPoll(false);
    setPollQuestion("");
    setPollOptions(["", ""]);
    await sendMessage("poll", pollQuestion.trim(), { question: pollQuestion.trim(), options });
  };

  const scheduleEvent = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeId) return;
    setBusy(true);
    try {
      await performAction("schedule-event", {
        conversationId: activeId,
        title: eventTitle,
        description: eventDescription,
        date: eventDate,
        time: eventTime,
        eventType,
        meeting: { location: eventLocation, meetingUrl: eventUrl },
      });
      setShowSchedule(false);
      setEventTitle("");
      setEventDescription("");
      setEventLocation("");
      setEventUrl("");
      await Promise.all([loadRoom(activeId), loadOverview()]);
    } catch (scheduleError) {
      setError(scheduleError instanceof Error ? scheduleError.message : "No se pudo guardar en la agenda.");
    } finally {
      setBusy(false);
    }
  };

  const mutateMessage = async (
    action: "edit-message" | "delete-message" | "toggle-pin" | "vote",
    message: WebChatMessage,
    extra: Record<string, unknown> = {},
  ) => {
    try {
      await performAction(action, { messageId: message.id, ...extra });
      if (activeId) await Promise.all([loadRoom(activeId), loadOverview()]);
    } catch (mutationError) {
      setError(mutationError instanceof Error ? mutationError.message : "No se pudo actualizar el mensaje.");
    }
  };

  const renameGroup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeId) return;
    try {
      await performAction("rename-group", {
        conversationId: activeId,
        title: groupRename,
      });
      await Promise.all([loadRoom(activeId), loadOverview()]);
    } catch (renameError) {
      setError(renameError instanceof Error ? renameError.message : "No se pudo renombrar el grupo.");
    }
  };

  const addGroupMember = async () => {
    if (!activeId || !addMemberEmail) return;
    try {
      await performAction("add-group-members", {
        conversationId: activeId,
        memberEmails: [addMemberEmail],
      });
      setAddMemberEmail("");
      await Promise.all([loadRoom(activeId), loadOverview()]);
    } catch (memberError) {
      setError(memberError instanceof Error ? memberError.message : "No se pudo agregar el contacto.");
    }
  };

  const toggleSound = () => {
    const enabled = !soundEnabledRef.current;
    soundEnabledRef.current = enabled;
    setSoundEnabled(enabled);
    if (overview?.actor.email) {
      try {
        window.localStorage.setItem(
          `${SOUND_KEY}_${overview.actor.email}`,
          String(enabled),
        );
      } catch (storageError) {
        console.error("No se pudo guardar la preferencia de sonido de WebChat.", storageError);
        setError("No se pudo guardar la preferencia de sonido.");
      }
    }
    if (enabled && window.AudioContext) {
      try {
        const context = audioContextRef.current || new window.AudioContext();
        audioContextRef.current = context;
        void context.resume().then(() => playKawaiiMeow(context)).catch((audioError: unknown) => {
          console.warn("El navegador no permitió reproducir el sonido de prueba.", audioError);
          setError("El navegador bloqueó el sonido. Vuelve a pulsar para activarlo.");
        });
      } catch (audioError) {
        console.warn("No se pudo activar el sonido de WebChat.", audioError);
        setError("Este navegador no permite reproducir el sonido de WebChat.");
      }
    }
  };

  const openNotificationConversation = async () => {
    if (!notification) return;
    const conversation = conversations.find(
      (item) => item.id === notification.conversationId,
    );
    setNotification(null);
    if (conversation) {
      await openConversation(conversation);
    } else {
      setActiveId(notification.conversationId);
      setOpen(true);
      setView("conversations");
      await loadRoom(notification.conversationId);
    }
  };

  const actorEmail = overview?.actor.email || "";
  const filteredContacts = useMemo(() => {
    const query = contactSearch.trim().toLowerCase();
    return contacts.filter((contact) => {
      if (contact.email === actorEmail) return false;
      if (!query) return true;
      return (
        contact.name.toLowerCase().includes(query) ||
        contact.email.includes(query) ||
        contact.department.toLowerCase().includes(query) ||
        roleLabel(contact.role).toLowerCase().includes(query)
      );
    });
  }, [contactSearch, contacts, actorEmail]);

  const visibleMessages = useMemo(() => {
    const messages = room?.messages || [];
    const query = search.trim().toLowerCase();
    if (!query) return messages;
    return messages.filter((message) => {
      if (message.body.toLowerCase().includes(query)) return true;
      return getAttachments(message).some((attachment) =>
        attachment.name.toLowerCase().includes(query),
      );
    });
  }, [room?.messages, search]);

  const bubblePointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    pointerRef.current = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: bubblePosition.x,
      originY: bubblePosition.y,
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const bubblePointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const pointer = pointerRef.current;
    if (!pointer || pointer.id !== event.pointerId) return;
    const deltaX = event.clientX - pointer.startX;
    const deltaY = event.clientY - pointer.startY;
    if (Math.abs(deltaX) + Math.abs(deltaY) > 5) pointer.moved = true;
    if (!pointer.moved) return;
    setBubblePosition({
      x: Math.max(8, Math.min(pointer.originX + deltaX, viewport.width - 36)),
      y: Math.max(8, Math.min(pointer.originY + deltaY, viewport.height - 68)),
    });
  };

  const bubblePointerUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (pointerRef.current?.id !== event.pointerId) return;
    if (pointerRef.current.moved) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 80);
    }
    pointerRef.current = null;
  };

  const toggleBubble = () => {
    if (suppressClickRef.current) return;
    setOpen((value) => !value);
  };

  const panelWidth = isPage ? "100%" : "min(400px, calc(100vw - 24px))";
  const panelHeight = isPage ? "min(760px, calc(100vh - 180px))" : "min(620px, calc(100vh - 24px))";
  const panelStyle = useMemo(() => {
    if (isPage || viewport.width === 0) return {};
    const width = Math.min(400, viewport.width - 24);
    const height = Math.min(620, viewport.height - 24);
    const left = Math.max(
      12,
      Math.min(
        bubblePosition.x > viewport.width / 2
          ? bubblePosition.x - width + 36
          : bubblePosition.x,
        viewport.width - width - 12,
      ),
    );
    const top = Math.max(
      12,
      Math.min(
        bubblePosition.y > viewport.height / 2
          ? bubblePosition.y - height + 60
          : bubblePosition.y,
        viewport.height - height - 12,
      ),
    );
    return { left, top, width, height };
  }, [bubblePosition, isPage, viewport]);

  const panelClass = isDark
    ? "border-[#303640] bg-[#111319] text-[#f3f4f6]"
    : "border-[#e2e6eb] bg-white text-[#171a20]";
  const softClass = isDark
    ? "border-[#303640] bg-[#1a1d24] text-[#f3f4f6]"
    : "border-[#e2e6eb] bg-[#f4f6f8] text-[#171a20]";
  const mutedClass = isDark ? "text-[#aeb5c1]" : "text-[#687180]";
  useEffect(
    () => () => {
      recorderRef.current?.stop();
      recordingStreamRef.current?.getTracks().forEach((track) => track.stop());
    },
    [],
  );

  if (!authReady) return null;

  return (
    <div
      ref={containerRef}
      className={isPage ? "relative z-10 w-full" : "fixed z-[80]"}
      style={
        isPage
          ? undefined
          : positionReady
            ? { left: bubblePosition.x, top: bubblePosition.y }
            : { display: "none" }
      }
    >
      {!isPage && !open && (
        <button
          type="button"
          aria-label="Abrir WebChat"
          title="Abrir WebChat"
          onPointerDown={bubblePointerDown}
          onPointerMove={bubblePointerMove}
          onPointerUp={bubblePointerUp}
          onPointerCancel={bubblePointerUp}
          onClick={toggleBubble}
          className="relative flex h-[60px] w-[34px] touch-none items-center justify-center rounded-full bg-[#f05a28] text-white shadow-[0_8px_24px_rgba(240,90,40,.35)] transition hover:bg-[#df4d1f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f05a28] focus-visible:ring-offset-2"
        >
          <MaterialIcon
            name={bubblePosition.x < viewport.width / 2 ? "chevron_right" : "chevron_left"}
            size={24}
          />
          {unreadTotal > 0 && (
            <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-[#dc2626] px-1 text-[10px] font-black leading-none text-white shadow">
              {unreadTotal > 9 ? "9+" : unreadTotal}
            </span>
          )}
        </button>
      )}

      {(open || isPage) && (
        <section
          aria-label="WebChat"
          className={`flex min-h-0 flex-col overflow-hidden rounded-3xl border shadow-2xl ${panelClass} ${
            isPage ? "mx-auto max-w-5xl" : "fixed"
          }`}
          style={
            isPage
              ? { width: panelWidth, height: panelHeight }
              : panelStyle
          }
        >
          <header className="flex shrink-0 items-center justify-between gap-3 bg-[#f05a28] px-4 py-3 text-white">
            <div className="flex min-w-0 items-center gap-2">
              {activeId && (
                <button
                  type="button"
                  aria-label="Volver a conversaciones"
                  onClick={() => {
                    setActiveId("");
                    setRoom(null);
                    setView("conversations");
                    setShowInfo(false);
                  }}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/90 hover:bg-white/15"
                >
                  <MaterialIcon name="arrow_back" size={20} />
                </button>
              )}
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
                <MaterialIcon name="forum" size={21} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold">
                  {currentConversation ? currentConversation.title : "WebChat"}
                </p>
                <p className="truncate text-[10px] text-white/80">
                  {currentConversation
                    ? `${room?.members.length || currentConversation.members?.length || 0} integrantes`
                    : overview?.actor.name || (error ? "Configuración pendiente" : "Mensajería de equipo")}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {activeId && (
                <>
                  <button
                    type="button"
                    aria-label="Buscar en la conversación"
                    onClick={() => setShowSearch((value) => !value)}
                    className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/15"
                  >
                    <MaterialIcon name="search" size={20} />
                  </button>
                  <button
                    type="button"
                    aria-label="Información del chat"
                    onClick={() => setShowInfo((value) => !value)}
                    className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/15"
                  >
                    <MaterialIcon name="info" size={20} />
                  </button>
                </>
              )}
              <button
                type="button"
                aria-label={soundEnabled ? "Silenciar notificaciones" : "Activar sonido de notificaciones"}
                title={soundEnabled ? "Silenciar notificaciones" : "Activar sonido de notificaciones"}
                onClick={toggleSound}
                className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/15"
              >
                <MaterialIcon
                  name={soundEnabled ? "volume_up" : "volume_off"}
                  size={20}
                />
              </button>
              <button
                type="button"
                aria-label="Crear conversación"
                onClick={() => setShowConversationMenu((value) => !value)}
                className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/15"
              >
                <MaterialIcon name={showConversationMenu ? "close" : "add"} size={22} />
              </button>
              {!isPage && (
                <button
                  type="button"
                  aria-label="Cerrar WebChat"
                  onClick={() => setOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/15"
                >
                  <MaterialIcon name="close" size={20} />
                </button>
              )}
            </div>
          </header>

          {showConversationMenu && (
            <div className={`grid shrink-0 grid-cols-2 gap-2 border-b p-3 ${panelClass}`}>
              <button
                type="button"
                onClick={() => {
                  setView("contacts");
                  setActiveId("");
                  setShowConversationMenu(false);
                }}
                className={`flex items-center gap-2 rounded-xl border p-2 text-left text-xs font-bold ${softClass}`}
              >
                <MaterialIcon name="person_search" size={19} className="text-[#f05a28]" />
                Contactos
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCreateGroup(true);
                  setShowConversationMenu(false);
                }}
                className={`flex items-center gap-2 rounded-xl border p-2 text-left text-xs font-bold ${softClass}`}
              >
                <MaterialIcon name="diversity_3" size={19} className="text-[#f05a28]" />
                Crear grupo
              </button>
              <button
                type="button"
                onClick={() => {
                  if (canChooseDepartment) {
                    setView("department");
                  } else {
                    void openDepartmentChat();
                  }
                  setShowConversationMenu(false);
                }}
                className={`flex items-center gap-2 rounded-xl border p-2 text-left text-xs font-bold ${softClass}`}
              >
                <MaterialIcon name="domain" size={19} className="text-[#f05a28]" />
                Grupo departamental
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowConversationMenu(false);
                  void openSelfChat();
                }}
                className={`flex items-center gap-2 rounded-xl border p-2 text-left text-xs font-bold ${softClass}`}
              >
                <MaterialIcon name="sticky_note_2" size={19} className="text-[#f05a28]" />
                Mi chat personal
              </button>
            </div>
          )}

          {showSearch && activeId && (
            <div className={`shrink-0 border-b p-2 ${panelClass}`}>
              <input
                autoFocus
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar mensajes y archivos"
                className={`w-full rounded-xl border px-3 py-2 text-xs outline-none focus:border-[#f05a28] ${softClass}`}
              />
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex shrink-0 items-start justify-between gap-2 border-b border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800"
            >
              <span>{error}</span>
              <button
                type="button"
                aria-label="Cerrar aviso"
                onClick={() => setError("")}
                className="shrink-0"
              >
                <MaterialIcon name="close" size={16} />
              </button>
            </div>
          )}

          {!overview && error && (
            <div className={`flex min-h-52 flex-1 flex-col items-center justify-center gap-2 p-6 text-center ${mutedClass}`}>
              <MaterialIcon name="lock" size={30} className="text-[#f05a28]" />
              <p className={`text-sm font-bold ${isDark ? "text-[#f3f4f6]" : "text-[#171a20]"}`}>
                No se pudo validar la sesión del chat
              </p>
              <p className="max-w-sm text-xs leading-5">
                La burbuja está disponible, pero para cargar conversaciones WebChat necesita una sesión válida de Firebase o Supabase. El acceso local de prueba no proporciona esa sesión.
              </p>
            </div>
          )}

          {!overview && !error && (
            <div className={`flex flex-1 items-center justify-center p-8 text-center text-sm ${mutedClass}`}>
              Conectando WebChat…
            </div>
          )}

          {overview && !activeId && view === "conversations" && (
            <div className={`min-h-0 flex-1 overflow-y-auto ${panelClass}`}>
              <div className={`sticky top-0 z-10 flex border-b p-2 ${panelClass}`}>
                <button
                  type="button"
                  onClick={() => setView("conversations")}
                  className={`flex-1 rounded-xl px-3 py-2 text-xs font-bold ${
                    view === "conversations" ? "bg-[#f05a28]/10 text-[#e34d20]" : mutedClass
                  }`}
                >
                  Chats
                </button>
                <button
                  type="button"
                  onClick={() => setView("contacts")}
                  className={`flex-1 rounded-xl px-3 py-2 text-xs font-bold ${mutedClass}`}
                >
                  Contactos
                </button>
              </div>
              {conversations.length === 0 ? (
                <div className={`flex h-full min-h-52 flex-col items-center justify-center p-6 text-center ${mutedClass}`}>
                  <MaterialIcon name="chat_bubble_outline" size={36} className="text-[#f05a28]" />
                  <p className={`mt-3 text-sm font-bold ${isDark ? "text-white" : "text-[#171a20]"}`}>
                    Tus conversaciones aparecerán aquí
                  </p>
                  <p className="mt-1 max-w-xs text-xs">
                    Usa el botón + para buscar contactos, crear un grupo o abrir tu chat departamental.
                  </p>
                </div>
              ) : (
                conversations.map((conversation) => (
                  <button
                    key={conversation.id}
                    type="button"
                    onClick={() => void openConversation(conversation)}
                    className={`flex w-full items-center gap-3 border-b px-3 py-3 text-left transition hover:bg-[#f05a28]/5 ${
                      isDark ? "border-[#252a33]" : "border-[#edf0f3]"
                    }`}
                  >
                    <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f05a28]/15 text-sm font-black text-[#e34d20]">
                      {conversation.kind === "department" ? (
                        <MaterialIcon name="apartment" size={21} />
                      ) : conversation.kind === "self" ? (
                        <MaterialIcon name="person" size={21} />
                      ) : conversation.kind === "group" ? (
                        <MaterialIcon name="groups" size={21} />
                      ) : (
                        initials(conversation.title)
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`flex items-center justify-between gap-2 text-sm font-bold ${isDark ? "text-[#f3f4f6]" : "text-[#171a20]"}`}>
                        <span className="truncate">{conversation.title}</span>
                        <span className={`shrink-0 text-[10px] font-medium ${mutedClass}`}>
                          {conversation.lastMessage?.createdAt
                            ? formatTime(conversation.lastMessage.createdAt)
                            : ""}
                        </span>
                      </span>
                      <span className={`mt-1 block truncate text-xs ${mutedClass}`}>
                        {conversation.lastMessage
                          ? `${conversation.lastMessage.senderName}: ${conversation.lastMessage.body}`
                          : conversation.kind === "self"
                            ? "Solo tú puedes ver este chat"
                            : `${conversation.members.length} integrantes`}
                      </span>
                    </span>
                    {conversation.unreadCount > 0 && (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#f05a28] px-1 text-[10px] font-black text-white">
                        {conversation.unreadCount > 9 ? "9+" : conversation.unreadCount}
                      </span>
                    )}
                  </button>
                ))
              )}
            </div>
          )}

          {overview && !activeId && view === "contacts" && (
            <div className={`flex min-h-0 flex-1 flex-col ${panelClass}`}>
              <div className={`sticky top-0 z-10 flex border-b p-2 ${panelClass}`}>
                <button
                  type="button"
                  onClick={() => setView("conversations")}
                  className={`flex-1 rounded-xl px-3 py-2 text-xs font-bold ${mutedClass}`}
                >
                  Chats
                </button>
                <button
                  type="button"
                  onClick={() => setView("contacts")}
                  className="flex-1 rounded-xl bg-[#f05a28]/10 px-3 py-2 text-xs font-bold text-[#e34d20]"
                >
                  Contactos
                </button>
              </div>
              <div className="shrink-0 p-3">
                <input
                  value={contactSearch}
                  onChange={(event) => setContactSearch(event.target.value)}
                  placeholder="Buscar nombre, rol o departamento"
                  className={`w-full rounded-xl border px-3 py-2 text-xs outline-none focus:border-[#f05a28] ${softClass}`}
                />
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
                {filteredContacts.map((contact) => (
                  <button
                    key={contact.email}
                    type="button"
                    disabled={busy}
                    onClick={() => void startDirect(contact)}
                    className={`flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-[#f05a28]/10 disabled:opacity-50`}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f05a28]/15 text-xs font-black text-[#e34d20]">
                      {initials(contact.name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-xs font-bold ${isDark ? "text-white" : "text-[#171a20]"}`}>
                        {contact.name}
                      </span>
                      <span className={`mt-0.5 block truncate text-[10px] ${mutedClass}`}>
                        {roleLabel(contact.role)} · {contact.department}
                      </span>
                    </span>
                    <MaterialIcon name="chat" size={18} className="text-[#f05a28]" />
                  </button>
                ))}
                {filteredContacts.length === 0 && (
                  <p className={`p-5 text-center text-xs ${mutedClass}`}>
                    No se encontraron contactos.
                  </p>
                )}
              </div>
            </div>
          )}

          {overview && !activeId && view === "department" && (
            <div className={`flex min-h-0 flex-1 flex-col p-4 ${panelClass}`}>
              <h2 className={`text-sm font-extrabold ${isDark ? "text-white" : "text-[#171a20]"}`}>
                Grupo departamental
              </h2>
              <p className={`mt-1 text-xs ${mutedClass}`}>
                Este grupo reúne a pasantes y líderes del departamento.
              </p>
              {canChooseDepartment ? (
                <div className="mt-4 flex min-h-0 flex-col gap-2 overflow-y-auto">
                  {overview.departments.map((department) => (
                    <button
                      key={department}
                      type="button"
                      disabled={busy}
                      onClick={() => void openDepartmentChat(department)}
                      className={`flex items-center gap-3 rounded-xl border p-3 text-left text-xs font-bold ${softClass}`}
                    >
                      <MaterialIcon name="location_city" size={20} className="text-[#f05a28]" />
                      {department}
                    </button>
                  ))}
                </div>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void openDepartmentChat()}
                  className="mt-4 flex items-center gap-3 rounded-xl bg-[#f05a28] p-3 text-left text-xs font-bold text-white disabled:opacity-50"
                >
                  <MaterialIcon name="apartment" size={20} />
                  Abrir grupo de {overview.actor.department}
                </button>
              )}
            </div>
          )}

          {overview && activeId && room && (
            <div className="relative flex min-h-0 flex-1">
              <div className={`flex min-h-0 min-w-0 flex-1 flex-col ${panelClass}`}>
                <div
                  ref={messageListRef}
                  className={`min-h-0 flex-1 overflow-y-auto p-3 ${isDark ? "bg-[#0b0d12]" : "bg-[#f6f7f9]"}`}
                >
                  {visibleMessages.length === 0 ? (
                    <div className={`flex h-full min-h-44 flex-col items-center justify-center text-center ${mutedClass}`}>
                      <MaterialIcon name="chat_bubble_outline" size={32} className="text-[#f05a28]" />
                      <p className={`mt-2 text-xs font-bold ${isDark ? "text-white" : "text-[#171a20]"}`}>
                        {search ? "No se encontraron mensajes" : "Inicia la conversación"}
                      </p>
                      {!search && (
                        <p className="mt-1 text-[11px]">
                          Los archivos y mensajes solo se muestran a los integrantes.
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {visibleMessages.map((message) => {
                        const mine = message.sender_email === overview.actor.email;
                        const attachments = getAttachments(message);
                        const options = Array.isArray(message.payload.options)
                          ? (message.payload.options as PollOption[])
                          : [];
                        const myVote = room.votes.find(
                          (vote) =>
                            vote.message_id === message.id &&
                            vote.voter_email === overview.actor.email,
                        )?.option_id;
                        return (
                          <article
                            key={message.id}
                            id={`webchat-message-${message.id}`}
                            className={`group/message flex ${mine ? "justify-end" : "justify-start"}`}
                          >
                            <div
                              className={`relative max-w-[88%] rounded-2xl px-3 py-2 shadow-sm ${
                                mine
                                  ? "rounded-br-sm bg-[#f05a28] text-white"
                                  : isDark
                                    ? "rounded-bl-sm border border-[#303640] bg-[#171a21] text-[#f3f4f6]"
                                    : "rounded-bl-sm border border-[#e2e6eb] bg-white text-[#171a20]"
                              }`}
                            >
                              <div className="mb-1 flex items-center gap-2">
                                <span className="max-w-40 truncate text-[10px] font-bold opacity-80">
                                  {mine ? "Tú" : message.sender_name}
                                </span>
                                {message.pinned && (
                                  <MaterialIcon name="push_pin" size={13} className="opacity-75" />
                                )}
                                <time className="ml-auto text-[9px] opacity-70">
                                  {formatTime(message.created_at)}
                                </time>
                              </div>
                              {message.deleted_at ? (
                                <p className="text-xs italic opacity-70">Mensaje eliminado</p>
                              ) : (
                                <>
                                  {message.kind === "poll" ? (
                                    <div className="min-w-48">
                                      <p className="text-xs font-bold">
                                        {String(message.payload.question || message.body)}
                                      </p>
                                      <div className="mt-2 space-y-1">
                                        {options.map((option) => {
                                          const count = room.votes.filter(
                                            (vote) =>
                                              vote.message_id === message.id &&
                                              vote.option_id === option.id,
                                          ).length;
                                          return (
                                            <button
                                              key={option.id}
                                              type="button"
                                              onClick={() => void mutateMessage("vote", message, { optionId: option.id })}
                                              className={`flex w-full items-center justify-between gap-3 rounded-lg border px-2 py-1.5 text-left text-[11px] ${
                                                myVote === option.id
                                                  ? "border-white/60 bg-white/20"
                                                  : "border-current/15 bg-black/5"
                                              }`}
                                            >
                                              <span>{option.label}</span>
                                              <span className="font-bold">{count}</span>
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  ) : message.kind === "event" ? (
                                    <div className="flex items-start gap-2">
                                      <MaterialIcon name="event" size={18} />
                                      <div>
                                        <p className="text-xs font-bold">{message.body}</p>
                                        <p className="mt-1 text-[10px] opacity-80">
                                          {String(message.payload.date || "")} · {String(message.payload.time || "")}
                                        </p>
                                        {typeof message.payload.description === "string" && (
                                          <p className="mt-1 text-[10px] opacity-80">{message.payload.description}</p>
                                        )}
                                      </div>
                                    </div>
                                  ) : (
                                    <>
                                      {message.kind === "text" && (
                                        <p className="whitespace-pre-wrap break-words text-xs leading-relaxed">
                                          {message.body}
                                        </p>
                                      )}
                                      {attachments.map((attachment) => (
                                        <div key={attachment.path} className="mt-1">
                                          {message.kind === "audio" || attachment.mimeType.startsWith("audio/") ? (
                                            <div className="min-w-52">
                                              <p className="mb-1 text-[10px] font-semibold">{attachment.name}</p>
                                              {attachment.url && (
                                                <audio controls preload="none" src={attachment.url} className="max-w-full" />
                                              )}
                                            </div>
                                          ) : attachment.mimeType.startsWith("image/") ? (
                                            <a
                                              href={attachment.url}
                                              target="_blank"
                                              rel="noreferrer"
                                              className="block overflow-hidden rounded-xl"
                                            >
                                              {attachment.url && (
                                                <Image
                                                  src={attachment.url}
                                                  alt={attachment.name}
                                                  width={240}
                                                  height={180}
                                                  unoptimized
                                                  className="max-h-44 w-auto max-w-full object-cover"
                                                />
                                              )}
                                            </a>
                                          ) : (
                                            <a
                                              href={attachment.url}
                                              target="_blank"
                                              rel="noreferrer"
                                              download={attachment.name}
                                              className="flex items-center gap-2 rounded-xl border border-current/20 p-2 text-[10px] font-semibold hover:bg-black/5"
                                            >
                                              <MaterialIcon name="description" size={20} />
                                              <span className="min-w-0">
                                                <span className="block truncate">{attachment.name}</span>
                                                <span className="opacity-70">{formatSize(attachment.size)}</span>
                                              </span>
                                            </a>
                                          )}
                                        </div>
                                      ))}
                                    </>
                                  )}
                                </>
                              )}
                              {mine && !message.deleted_at && (
                                <div className="absolute -top-3 right-1 hidden items-center gap-0.5 rounded-lg border border-black/10 bg-white p-0.5 text-[#374151] shadow group-hover/message:flex group-focus-within/message:flex">
                                  {message.kind === "text" && (
                                    <button
                                      type="button"
                                      title="Editar mensaje"
                                      aria-label="Editar mensaje"
                                      onClick={() => {
                                        const edited = window.prompt("Edita tu mensaje", message.body);
                                        if (edited?.trim()) {
                                          void mutateMessage("edit-message", message, { body: edited.trim() });
                                        }
                                      }}
                                      className="flex h-6 w-6 items-center justify-center rounded hover:bg-slate-100"
                                    >
                                      <MaterialIcon name="edit" size={13} />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    title={message.pinned ? "Quitar fijado" : "Fijar mensaje"}
                                    aria-label={message.pinned ? "Quitar fijado" : "Fijar mensaje"}
                                    onClick={() => void mutateMessage("toggle-pin", message, { pinned: !message.pinned })}
                                    className="flex h-6 w-6 items-center justify-center rounded hover:bg-slate-100"
                                  >
                                    <MaterialIcon name="push_pin" size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    title="Eliminar para todos"
                                    aria-label="Eliminar mensaje para todos"
                                    onClick={() => {
                                      if (window.confirm("¿Eliminar este mensaje para todos los integrantes?")) {
                                        void mutateMessage("delete-message", message);
                                      }
                                    }}
                                    className="flex h-6 w-6 items-center justify-center rounded text-red-600 hover:bg-red-50"
                                  >
                                    <MaterialIcon name="delete" size={13} />
                                  </button>
                                </div>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
                <div className={`relative shrink-0 border-t p-2 ${panelClass}`}>
                  {showAttachmentMenu && activeId && (
                    <div className={`absolute bottom-full left-2 z-20 mb-2 grid w-[calc(100%-16px)] grid-cols-3 gap-1.5 rounded-2xl border p-2 shadow-xl ${panelClass}`}>
                      <button type="button" onClick={() => void startVoiceNote()} className={`flex flex-col items-center gap-1 rounded-xl p-2 text-[9px] font-bold ${softClass}`}>
                        <MaterialIcon name={recording ? "stop_circle" : "mic"} size={20} className={recording ? "text-red-500" : "text-[#f05a28]"} />
                        {recording ? "Detener" : "Audio"}
                      </button>
                      <button type="button" onClick={() => fileInputRef.current?.click()} className={`flex flex-col items-center gap-1 rounded-xl p-2 text-[9px] font-bold ${softClass}`}>
                        <MaterialIcon name="attach_file" size={20} className="text-[#f05a28]" />
                        Adjuntar
                      </button>
                      <button type="button" onClick={() => cameraInputRef.current?.click()} className={`flex flex-col items-center gap-1 rounded-xl p-2 text-[9px] font-bold ${softClass}`}>
                        <MaterialIcon name="photo_camera" size={20} className="text-[#f05a28]" />
                        Cámara
                      </button>
                      <button type="button" onClick={() => fileInputRef.current?.click()} className={`flex flex-col items-center gap-1 rounded-xl p-2 text-[9px] font-bold ${softClass}`}>
                        <MaterialIcon name="description" size={20} className="text-[#f05a28]" />
                        Documentos
                      </button>
                      <button type="button" onClick={() => setShowPoll(true)} className={`flex flex-col items-center gap-1 rounded-xl p-2 text-[9px] font-bold ${softClass}`}>
                        <MaterialIcon name="poll" size={20} className="text-[#f05a28]" />
                        Encuesta
                      </button>
                      <button type="button" onClick={() => imageInputRef.current?.click()} className={`flex flex-col items-center gap-1 rounded-xl p-2 text-[9px] font-bold ${softClass}`}>
                        <MaterialIcon name="photo_library" size={20} className="text-[#f05a28]" />
                        Galería
                      </button>
                      <button type="button" onClick={() => setShowSchedule(true)} className={`col-span-3 flex items-center justify-center gap-2 rounded-xl p-2 text-[10px] font-bold ${softClass}`}>
                        <MaterialIcon name="event_available" size={19} className="text-[#f05a28]" />
                        Agendar actividad o reunión
                      </button>
                    </div>
                  )}
                  <form onSubmit={handleSendText} className="flex items-end gap-2">
                    <button
                      type="button"
                      aria-label="Adjuntar contenido"
                      onClick={() => setShowAttachmentMenu((value) => !value)}
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${isDark ? "bg-[#252a33] text-[#f3f4f6]" : "bg-[#f1f3f5] text-[#414956]"}`}
                    >
                      <MaterialIcon name={showAttachmentMenu ? "close" : "add"} size={22} />
                    </button>
                    <textarea
                      ref={textInputRef}
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" && !event.shiftKey) {
                          event.preventDefault();
                          event.currentTarget.form?.requestSubmit();
                        }
                      }}
                      rows={1}
                      maxLength={4000}
                      placeholder="Escribe un mensaje…"
                      className={`max-h-24 min-h-10 flex-1 resize-y rounded-2xl border px-3 py-2.5 text-xs outline-none focus:border-[#f05a28] ${softClass}`}
                    />
                    <button
                      type="submit"
                      disabled={!draft.trim() || busy}
                      aria-label="Enviar mensaje"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f05a28] text-white disabled:opacity-40"
                    >
                      <MaterialIcon name="send" size={18} />
                    </button>
                  </form>
                </div>
              </div>
              {showInfo && (
                <aside className={`absolute inset-0 z-10 flex flex-col border-l p-3 ${panelClass}`}>
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold">Información del chat</h3>
                    <button type="button" aria-label="Cerrar información" onClick={() => setShowInfo(false)}>
                      <MaterialIcon name="close" size={19} />
                    </button>
                  </div>
                  <div className="mt-3 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
                    {room.conversation.kind === "group" && room.membership.is_admin && (
                      <form onSubmit={renameGroup} className="flex gap-2">
                        <input
                          value={groupRename || room.conversation.title}
                          onChange={(event) => setGroupRename(event.target.value)}
                          maxLength={80}
                          aria-label="Nombre del grupo"
                          className={`min-w-0 flex-1 rounded-lg border px-2 py-1.5 text-xs ${softClass}`}
                        />
                        <button type="submit" className="rounded-lg bg-[#f05a28] px-2 text-[10px] font-bold text-white">
                          Guardar
                        </button>
                      </form>
                    )}
                    <section>
                      <h4 className={`text-[10px] font-extrabold uppercase tracking-wide ${mutedClass}`}>
                        Integrantes · {room.members.length}
                      </h4>
                      <div className="mt-2 space-y-1">
                        {room.members.map((member) => (
                          <div key={member.user_email} className={`flex items-center gap-2 rounded-lg p-2 ${softClass}`}>
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f05a28]/15 text-[9px] font-black text-[#e34d20]">
                              {initials(member.display_name)}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[10px] font-bold">{member.display_name}</span>
                              <span className={`block truncate text-[9px] ${mutedClass}`}>
                                {roleLabel(member.role)}{member.is_admin ? " · Admin del grupo" : ""}
                              </span>
                            </span>
                          </div>
                        ))}
                      </div>
                    </section>
                    {room.conversation.kind === "group" && room.membership.is_admin && (
                      <div className="flex gap-2">
                        <select
                          value={addMemberEmail}
                          onChange={(event) => setAddMemberEmail(event.target.value)}
                          aria-label="Agregar integrante"
                          className={`min-w-0 flex-1 rounded-lg border px-2 py-1.5 text-[10px] ${softClass}`}
                        >
                          <option value="">Agregar contacto…</option>
                          {contacts
                            .filter((contact) => !room.members.some((member) => member.user_email === contact.email))
                            .map((contact) => (
                              <option key={contact.email} value={contact.email}>{contact.name}</option>
                            ))}
                        </select>
                        <button type="button" onClick={() => void addGroupMember()} disabled={!addMemberEmail} className="rounded-lg bg-[#f05a28] px-2 text-[10px] font-bold text-white disabled:opacity-40">
                          Agregar
                        </button>
                      </div>
                    )}
                    <section>
                      <h4 className={`text-[10px] font-extrabold uppercase tracking-wide ${mutedClass}`}>
                        Mensajes fijados
                      </h4>
                      <div className="mt-2 space-y-1">
                        {room.messages.filter((message) => message.pinned).map((message) => (
                          <button
                            key={message.id}
                            type="button"
                            onClick={() => {
                              setShowInfo(false);
                              document.getElementById(`webchat-message-${message.id}`)?.scrollIntoView({ behavior: "smooth" });
                            }}
                            className={`block w-full truncate rounded-lg p-2 text-left text-[10px] ${softClass}`}
                          >
                            {message.body || (message.kind === "poll" ? "Encuesta" : "Archivo adjunto")}
                          </button>
                        ))}
                        {room.messages.every((message) => !message.pinned) && (
                          <p className={`mt-1 text-[10px] ${mutedClass}`}>No hay mensajes fijados.</p>
                        )}
                      </div>
                    </section>
                    <section>
                      <h4 className={`text-[10px] font-extrabold uppercase tracking-wide ${mutedClass}`}>
                        Archivos, imágenes y enlaces
                      </h4>
                      <div className="mt-2 space-y-1">
                        {room.messages.flatMap((message) =>
                          getAttachments(message).map((attachment) => (
                            <a
                              key={attachment.path}
                              href={attachment.url}
                              target="_blank"
                              rel="noreferrer"
                              download={attachment.name}
                              className={`flex items-center gap-2 truncate rounded-lg p-2 text-[10px] ${softClass}`}
                            >
                              <MaterialIcon name={attachment.mimeType.startsWith("image/") ? "image" : attachment.mimeType.startsWith("audio/") ? "graphic_eq" : "description"} size={17} className="text-[#f05a28]" />
                              <span className="truncate">{attachment.name}</span>
                            </a>
                          )),
                        )}
                        {room.messages
                          .filter((message) => /https?:\/\/\S+/i.test(message.body))
                          .map((message) => {
                            const link = message.body.match(/https?:\/\/\S+/i)?.[0];
                            return link ? (
                              <a key={`${message.id}-link`} href={link} target="_blank" rel="noreferrer" className={`block truncate rounded-lg p-2 text-[10px] text-[#f05a28] underline ${softClass}`}>
                                {link}
                              </a>
                            ) : null;
                          })}
                      </div>
                    </section>
                  </div>
                </aside>
              )}
            </div>
          )}

          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(event) => event.target.files && void uploadFiles(event.target.files, true)}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(event) => event.target.files && void uploadFiles(event.target.files, true)}
          />
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.txt,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,image/*,audio/*"
            multiple
            className="hidden"
            onChange={(event) => event.target.files && void uploadFiles(event.target.files)}
          />
        </section>
      )}

      {notification && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed right-4 top-4 z-[110] flex w-[min(360px,calc(100vw-32px))] items-start gap-3 rounded-2xl border p-3 shadow-2xl ${
            isDark
              ? "border-[#454b56] bg-[#171a21] text-[#f3f4f6]"
              : "border-[#e2e6eb] bg-white text-[#171a20]"
          }`}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f05a28]/15 text-[#f05a28]">
            <MaterialIcon name="notifications_active" size={20} />
          </span>
          <button
            type="button"
            onClick={() => void openNotificationConversation()}
            className="min-w-0 flex-1 text-left"
          >
            <span className="block text-xs font-extrabold">Nuevo mensaje · {notification.title}</span>
            <span className={`mt-1 block truncate text-[11px] ${mutedClass}`}>
              {notification.body}
            </span>
          </button>
          <button
            type="button"
            aria-label="Cerrar notificación"
            onClick={() => setNotification(null)}
            className={`shrink-0 ${mutedClass}`}
          >
            <MaterialIcon name="close" size={17} />
          </button>
        </div>
      )}

      {showCreateGroup && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-3">
          <form onSubmit={createGroup} className={`flex max-h-[85vh] w-full max-w-md flex-col rounded-3xl border p-4 shadow-2xl ${panelClass}`}>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold">Crear grupo</h2>
              <button type="button" aria-label="Cerrar" onClick={() => setShowCreateGroup(false)}>
                <MaterialIcon name="close" size={20} />
              </button>
            </div>
            <input
              value={groupName}
              onChange={(event) => setGroupName(event.target.value)}
              required
              maxLength={80}
              placeholder="Nombre del grupo"
              className={`mt-3 rounded-xl border px-3 py-2 text-xs ${softClass}`}
            />
            <input
              value={contactSearch}
              onChange={(event) => setContactSearch(event.target.value)}
              placeholder="Buscar integrantes"
              className={`mt-2 rounded-xl border px-3 py-2 text-xs ${softClass}`}
            />
            <div className="mt-2 min-h-0 flex-1 overflow-y-auto">
              {filteredContacts.map((contact) => (
                <label key={contact.email} className={`flex cursor-pointer items-center gap-2 rounded-lg p-2 text-xs hover:bg-[#f05a28]/10`}>
                  <input
                    type="checkbox"
                    checked={groupMembers.includes(contact.email)}
                    onChange={(event) =>
                      setGroupMembers((members) =>
                        event.target.checked
                          ? [...members, contact.email]
                          : members.filter((email) => email !== contact.email),
                      )
                    }
                    className="accent-[#f05a28]"
                  />
                  <span className="min-w-0 flex-1 truncate font-semibold">{contact.name}</span>
                  <span className={`shrink-0 text-[9px] ${mutedClass}`}>{roleLabel(contact.role)}</span>
                </label>
              ))}
            </div>
            <button type="submit" disabled={busy || groupMembers.length === 0} className="mt-3 rounded-xl bg-[#f05a28] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50">
              Crear grupo · {groupMembers.length + 1}
            </button>
          </form>
        </div>
      )}

      {showPoll && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-3">
          <form onSubmit={createPoll} className={`w-full max-w-sm rounded-3xl border p-4 shadow-2xl ${panelClass}`}>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold">Crear encuesta</h2>
              <button type="button" aria-label="Cerrar" onClick={() => setShowPoll(false)}>
                <MaterialIcon name="close" size={20} />
              </button>
            </div>
            <input
              value={pollQuestion}
              onChange={(event) => setPollQuestion(event.target.value)}
              required
              maxLength={240}
              placeholder="Pregunta"
              className={`mt-3 w-full rounded-xl border px-3 py-2 text-xs ${softClass}`}
            />
            <div className="mt-2 space-y-2">
              {pollOptions.map((option, index) => (
                <input
                  key={index}
                  value={option}
                  onChange={(event) =>
                    setPollOptions((options) =>
                      options.map((value, i) => (i === index ? event.target.value : value)),
                    )
                  }
                  required
                  maxLength={120}
                  placeholder={`Opción ${index + 1}`}
                  className={`w-full rounded-xl border px-3 py-2 text-xs ${softClass}`}
                />
              ))}
            </div>
            {pollOptions.length < 8 && (
              <button type="button" onClick={() => setPollOptions((options) => [...options, ""])} className="mt-2 text-xs font-bold text-[#f05a28]">
                + Agregar opción
              </button>
            )}
            {pollOptions.length > 2 && (
              <button type="button" onClick={() => setPollOptions((options) => options.slice(0, -1))} className={`ml-3 text-xs ${mutedClass}`}>
                Quitar última
              </button>
            )}
            <button type="submit" disabled={busy} className="mt-4 w-full rounded-xl bg-[#f05a28] px-4 py-2.5 text-xs font-bold text-white">
              Enviar encuesta
            </button>
          </form>
        </div>
      )}

      {showSchedule && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-3">
          <form onSubmit={scheduleEvent} className={`max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border p-4 shadow-2xl ${panelClass}`}>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold">Agendar en la agenda</h2>
              <button type="button" aria-label="Cerrar" onClick={() => setShowSchedule(false)}>
                <MaterialIcon name="close" size={20} />
              </button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <label className="col-span-2 text-[10px] font-bold">
                Tipo
                <select value={eventType} onChange={(event) => setEventType(event.target.value as "actividad" | "reunion")} className={`mt-1 w-full rounded-xl border px-3 py-2 text-xs ${softClass}`}>
                  <option value="reunion">Reunión</option>
                  <option value="actividad">Actividad</option>
                </select>
              </label>
              <input value={eventTitle} onChange={(event) => setEventTitle(event.target.value)} required maxLength={120} placeholder="Título" className={`col-span-2 rounded-xl border px-3 py-2 text-xs ${softClass}`} />
              <input type="date" value={eventDate} onChange={(event) => setEventDate(event.target.value)} required className={`rounded-xl border px-3 py-2 text-xs ${softClass}`} />
              <input type="time" value={eventTime} onChange={(event) => setEventTime(event.target.value)} required className={`rounded-xl border px-3 py-2 text-xs ${softClass}`} />
              <textarea value={eventDescription} onChange={(event) => setEventDescription(event.target.value)} maxLength={1000} placeholder="Descripción" rows={3} className={`col-span-2 rounded-xl border px-3 py-2 text-xs ${softClass}`} />
              {eventType === "reunion" && (
                <>
                  <input value={eventLocation} onChange={(event) => setEventLocation(event.target.value)} maxLength={200} placeholder="Lugar (opcional)" className={`rounded-xl border px-3 py-2 text-xs ${softClass}`} />
                  <input value={eventUrl} onChange={(event) => setEventUrl(event.target.value)} maxLength={500} type="url" placeholder="Enlace de reunión (opcional)" className={`rounded-xl border px-3 py-2 text-xs ${softClass}`} />
                </>
              )}
            </div>
            <p className={`mt-2 text-[10px] ${mutedClass}`}>
              Se compartirá con los integrantes del chat y aparecerá en la agenda de la plataforma.
            </p>
            <button type="submit" disabled={busy} className="mt-3 w-full rounded-xl bg-[#f05a28] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50">
              Guardar en agenda
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
