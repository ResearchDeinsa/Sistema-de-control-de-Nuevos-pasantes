import { randomUUID } from "node:crypto";
import { applyLiveActionAsync } from "@/src/lib/state/liveStateStore";
import {
  isAllDepartmentsSector,
  normalizeFixedDepartment,
} from "@/src/services/adminTypes";
import type { AgendaEvent, UserRole } from "@/src/services/adminTypes";
import {
  getErrorResponse,
  getWebChatContext,
  isRecord,
  normalizeWebChatEmail,
  requireString,
  throwIfSupabaseError,
  WebChatError,
  type WebChatContext,
} from "@/src/lib/webchat/server";

interface ConversationRow {
  id: string;
  kind: "direct" | "group" | "department" | "self";
  title: string;
  department: string | null;
  direct_key: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

interface MemberRow {
  conversation_id: string;
  user_email: string;
  display_name: string;
  role: UserRole;
  is_admin: boolean;
  last_read_at: string;
}

interface MessageRow {
  id: string;
  conversation_id: string;
  sender_email: string;
  sender_name: string;
  sender_role: UserRole;
  kind: "text" | "image" | "file" | "audio" | "poll" | "event";
  body: string;
  payload: Record<string, unknown>;
  pinned: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface PollOption {
  id: string;
  label: string;
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function assertUuid(value: unknown, label: string): string {
  if (typeof value !== "string" || !UUID_PATTERN.test(value)) {
    throw new WebChatError(`${label} no es válido.`, 400);
  }
  return value;
}

function getSupabaseError(error: { code?: string; message: string } | null) {
  throwIfSupabaseError(error);
}

async function getMembership(
  context: WebChatContext,
  conversationId: string,
): Promise<MemberRow> {
  const { data, error } = await context.db
    .from("webchat_members")
    .select("*")
    .eq("conversation_id", conversationId)
    .eq("user_email", context.actor.email)
    .maybeSingle();
  getSupabaseError(error);
  if (!data) {
    throw new WebChatError("No tienes acceso a esta conversación.", 403);
  }
  return data as MemberRow;
}

async function getConversation(
  context: WebChatContext,
  conversationId: string,
): Promise<ConversationRow> {
  const { data, error } = await context.db
    .from("webchat_conversations")
    .select("*")
    .eq("id", conversationId)
    .maybeSingle();
  getSupabaseError(error);
  if (!data) throw new WebChatError("No se encontró la conversación.", 404);
  return data as ConversationRow;
}

async function getConversationMembers(
  context: WebChatContext,
  conversationId: string,
): Promise<MemberRow[]> {
  const { data, error } = await context.db
    .from("webchat_members")
    .select("*")
    .eq("conversation_id", conversationId)
    .order("joined_at", { ascending: true });
  getSupabaseError(error);
  return (data || []) as MemberRow[];
}

async function addMembers(
  context: WebChatContext,
  conversationId: string,
  members: Array<{
    email: string;
    name: string;
    role: UserRole;
    isAdmin?: boolean;
  }>,
): Promise<void> {
  if (members.length === 0) return;
  const { error } = await context.db.from("webchat_members").upsert(
    members.map((member) => ({
      conversation_id: conversationId,
      user_email: member.email,
      display_name: member.name,
      role: member.role,
      is_admin: member.isAdmin === true,
    })),
    { onConflict: "conversation_id,user_email" },
  );
  getSupabaseError(error);
}

async function getOrCreateConversation(
  context: WebChatContext,
  input: {
    kind: "direct" | "department" | "self";
    key: string;
    title: string;
    department?: string;
    members: Array<{
      email: string;
      name: string;
      role: UserRole;
      isAdmin?: boolean;
    }>;
  },
): Promise<ConversationRow> {
  const findConversation = async () => {
    const { data, error } = await context.db
      .from("webchat_conversations")
      .select("*")
      .eq("direct_key", input.key)
      .maybeSingle();
    getSupabaseError(error);
    return data as ConversationRow | null;
  };

  let conversation = await findConversation();
  if (!conversation) {
    const { data, error } = await context.db
      .from("webchat_conversations")
      .insert({
        kind: input.kind,
        title: input.title,
        department: input.department || null,
        direct_key: input.key,
        created_by: context.actor.email,
      })
      .select("*")
      .single();
    if (error?.code === "23505") {
      conversation = await findConversation();
    } else {
      getSupabaseError(error);
      conversation = data as ConversationRow;
    }
  }
  if (!conversation) {
    throw new WebChatError("No se pudo abrir la conversación.", 503);
  }
  await addMembers(context, conversation.id, input.members);
  return conversation;
}

async function listConversations(context: WebChatContext) {
  const { data: memberships, error: membershipsError } = await context.db
    .from("webchat_members")
    .select("conversation_id,last_read_at")
    .eq("user_email", context.actor.email);
  getSupabaseError(membershipsError);
  const memberRows = (memberships || []) as Array<{
    conversation_id: string;
    last_read_at: string;
  }>;
  if (memberRows.length === 0) return [];

  const { data, error } = await context.db
    .from("webchat_conversations")
    .select("*")
    .in(
      "id",
      memberRows.map((member) => member.conversation_id),
    )
    .order("updated_at", { ascending: false });
  getSupabaseError(error);
  const conversations = (data || []) as ConversationRow[];

  return Promise.all(
    conversations.map(async (conversation) => {
      const membership = memberRows.find(
        (member) => member.conversation_id === conversation.id,
      );
      const [membersResult, latestResult, unreadResult] = await Promise.all([
        context.db
          .from("webchat_members")
          .select("user_email,display_name,role,is_admin")
          .eq("conversation_id", conversation.id),
        context.db
          .from("webchat_messages")
          .select("id,body,kind,sender_email,sender_name,created_at,payload")
          .eq("conversation_id", conversation.id)
          .is("deleted_at", null)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        context.db
          .from("webchat_messages")
          .select("id", { count: "exact", head: true })
          .eq("conversation_id", conversation.id)
          .neq("sender_email", context.actor.email)
          .gt("created_at", membership?.last_read_at || "1970-01-01T00:00:00Z")
          .is("deleted_at", null),
      ]);
      getSupabaseError(membersResult.error);
      getSupabaseError(latestResult.error);
      getSupabaseError(unreadResult.error);

      const members = (membersResult.data || []) as Array<{
        user_email: string;
        display_name: string;
        role: UserRole;
        is_admin: boolean;
      }>;
      const otherMember = members.find(
        (member) => member.user_email !== context.actor.email,
      );
      let title = conversation.title;
      if (conversation.kind === "self") title = "Mi chat personal";
      if (conversation.kind === "direct") {
        title = otherMember?.display_name || "Chat privado";
      }
      if (conversation.kind === "department") {
        title = `Departamento · ${conversation.department || ""}`;
      }
      const latest = latestResult.data as
        | {
            body: string;
            kind: string;
            id: string;
            sender_email: string;
            sender_name: string;
            created_at: string;
            payload: Record<string, unknown>;
          }
        | null;

      return {
        ...conversation,
        title,
        members,
        unreadCount: unreadResult.count || 0,
        lastMessage: latest
          ? {
              body:
                latest.kind === "text"
                  ? latest.body
                  : latest.kind === "poll"
                    ? "Encuesta"
                    : latest.kind === "audio"
                      ? "Nota de voz"
                      : latest.kind === "event"
                        ? "Actividad o reunión"
                        : "Archivo adjunto",
              senderName: latest.sender_name,
              senderEmail: latest.sender_email,
              id: latest.id,
              createdAt: latest.created_at,
            }
          : null,
      };
    }),
  );
}

async function signMessageAttachments(
  context: WebChatContext,
  message: MessageRow,
) {
  const rawAttachments = message.payload.attachments;
  if (!Array.isArray(rawAttachments)) return message;
  const attachments = await Promise.all(
    rawAttachments.map(async (item) => {
      if (!isRecord(item) || typeof item.path !== "string") return item;
      const { data, error } = await context.db.storage
        .from("webchat-files")
        .createSignedUrl(item.path, 300);
      getSupabaseError(error);
      return { ...item, url: data?.signedUrl || "" };
    }),
  );
  return { ...message, payload: { ...message.payload, attachments } };
}

async function getConversationView(
  context: WebChatContext,
  conversationId: string,
) {
  const [conversation, membership] = await Promise.all([
    getConversation(context, conversationId),
    getMembership(context, conversationId),
  ]);
  const [members, messagesResult] = await Promise.all([
    getConversationMembers(context, conversationId),
    context.db
      .from("webchat_messages")
      .select("*")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);
  getSupabaseError(messagesResult.error);
  const messages = ((messagesResult.data || []) as MessageRow[]).reverse();
  const pollIds = messages.filter((message) => message.kind === "poll").map((message) => message.id);
  let votes: Array<{
    message_id: string;
    voter_email: string;
    option_id: string;
  }> = [];
  if (pollIds.length > 0) {
    const { data, error } = await context.db
      .from("webchat_poll_votes")
      .select("message_id,voter_email,option_id")
      .in("message_id", pollIds);
    getSupabaseError(error);
    votes = (data || []) as typeof votes;
  }

  const signedMessages = await Promise.all(
    messages.map((message) => signMessageAttachments(context, message)),
  );
  const { error: readError } = await context.db
    .from("webchat_members")
    .update({ last_read_at: new Date().toISOString() })
    .eq("conversation_id", conversationId)
    .eq("user_email", context.actor.email);
  getSupabaseError(readError);

  return {
    conversation,
    membership,
    members,
    messages: signedMessages,
    votes,
  };
}

async function insertMessage(
  context: WebChatContext,
  conversationId: string,
  input: {
    kind: MessageRow["kind"];
    body: string;
    payload?: Record<string, unknown>;
  },
) {
  await getMembership(context, conversationId);
  const { data, error } = await context.db
    .from("webchat_messages")
    .insert({
      conversation_id: conversationId,
      sender_email: context.actor.email,
      sender_name: context.actor.name,
      sender_role: context.actor.role,
      kind: input.kind,
      body: input.body,
      payload: input.payload || {},
    })
    .select("*")
    .single();
  getSupabaseError(error);
  const { error: updateError } = await context.db
    .from("webchat_conversations")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", conversationId);
  getSupabaseError(updateError);
  return data as MessageRow;
}

function validatePollOptions(value: unknown): PollOption[] {
  if (!Array.isArray(value) || value.length < 2 || value.length > 8) {
    throw new WebChatError("Una encuesta debe tener entre 2 y 8 opciones.", 400);
  }
  const options = value.map((option, index) => {
    if (!isRecord(option)) {
      throw new WebChatError("Las opciones de la encuesta no son válidas.", 400);
    }
    return {
      id: requireString(option.id, `Opción ${index + 1}`, 80),
      label: requireString(option.label, `Opción ${index + 1}`, 120),
    };
  });
  if (new Set(options.map((option) => option.id)).size !== options.length) {
    throw new WebChatError("Las opciones de la encuesta deben ser únicas.", 400);
  }
  return options;
}

async function createDepartmentConversation(
  context: WebChatContext,
  requestedDepartment: unknown,
) {
  const department =
    typeof requestedDepartment === "string" && requestedDepartment.trim()
      ? requestedDepartment.trim()
      : context.actor.department;
  const validDepartment = context.departments.find(
    (item) =>
      normalizeFixedDepartment(item) === normalizeFixedDepartment(department),
  );
  if (!validDepartment) {
    throw new WebChatError("Selecciona un departamento válido.", 400);
  }
  if (
    context.actor.role !== "superadmin" &&
    !(
      context.actor.role === "lider" &&
      isAllDepartmentsSector(context.actor.department)
    ) &&
    normalizeFixedDepartment(context.actor.department) !==
      normalizeFixedDepartment(validDepartment)
  ) {
    throw new WebChatError(
      "Solo puedes abrir el grupo de tu departamento.",
      403,
    );
  }

  const departmentMembers = context.contacts.filter(
    (contact) =>
      ["pasante", "lider"].includes(contact.role) &&
      normalizeFixedDepartment(contact.department) ===
        normalizeFixedDepartment(validDepartment),
  );
  if (!departmentMembers.some((member) => member.email === context.actor.email)) {
    departmentMembers.push(context.actor);
  }
  const key = `department:${normalizeFixedDepartment(validDepartment).toLowerCase()}`;
  const conversation = await getOrCreateConversation(context, {
    kind: "department",
    key,
    title: `Departamento · ${validDepartment}`,
    department: validDepartment,
    members: departmentMembers.map((member) => ({
      email: member.email,
      name: member.name,
      role: member.role,
    })),
  });
  return conversation;
}

async function handleAction(context: WebChatContext, body: Record<string, unknown>) {
  const action = requireString(body.action, "Acción", 40);

  if (action === "open-direct") {
    const targetEmail = normalizeWebChatEmail(
      requireString(body.targetEmail, "Contacto", 254),
    );
    if (targetEmail === context.actor.email) {
      throw new WebChatError(
        "Para hablar contigo, abre tu chat personal.",
        400,
      );
    }
    const contact = context.contacts.find((item) => item.email === targetEmail);
    if (!contact) throw new WebChatError("No se encontró el contacto.", 404);
    const pair = [context.actor.email, targetEmail].sort();
    const conversation = await getOrCreateConversation(context, {
      kind: "direct",
      key: `direct:${pair[0]}|${pair[1]}`,
      title: contact.name,
      members: [
        {
          email: context.actor.email,
          name: context.actor.name,
          role: context.actor.role,
        },
        {
          email: contact.email,
          name: contact.name,
          role: contact.role,
        },
      ],
    });
    return { conversation };
  }

  if (action === "open-self") {
    const conversation = await getOrCreateConversation(context, {
      kind: "self",
      key: `self:${context.actor.email}`,
      title: "Mi chat personal",
      members: [
        {
          email: context.actor.email,
          name: context.actor.name,
          role: context.actor.role,
          isAdmin: true,
        },
      ],
    });
    return { conversation };
  }

  if (action === "open-department") {
    const conversation = await createDepartmentConversation(
      context,
      body.department,
    );
    return { conversation };
  }

  if (action === "create-group") {
    const title = requireString(body.title, "Nombre del grupo", 80);
    if (!Array.isArray(body.memberEmails)) {
      throw new WebChatError("Selecciona al menos un contacto.", 400);
    }
    const emails = [
      ...new Set(
        body.memberEmails
          .filter((value): value is string => typeof value === "string")
          .map(normalizeWebChatEmail)
          .filter((email) => email && email !== context.actor.email),
      ),
    ];
    if (emails.length < 1 || emails.length > 49) {
      throw new WebChatError(
        "Un grupo necesita entre 2 y 50 participantes, incluido quien lo crea.",
        400,
      );
    }
    const selectedContacts = emails.map((email) => {
      const contact = context.contacts.find((item) => item.email === email);
      if (!contact) throw new WebChatError("Hay un contacto no válido.", 400);
      return contact;
    });
    const { data, error } = await context.db
      .from("webchat_conversations")
      .insert({
        kind: "group",
        title,
        created_by: context.actor.email,
      })
      .select("*")
      .single();
    getSupabaseError(error);
    const conversation = data as ConversationRow;
    await addMembers(context, conversation.id, [
      {
        email: context.actor.email,
        name: context.actor.name,
        role: context.actor.role,
        isAdmin: true,
      },
      ...selectedContacts.map((contact) => ({
        email: contact.email,
        name: contact.name,
        role: contact.role,
      })),
    ]);
    return { conversation };
  }

  if (action === "send-message") {
    const conversationId = assertUuid(body.conversationId, "Conversación");
    const kind = body.kind;
    if (
      kind !== "text" &&
      kind !== "image" &&
      kind !== "file" &&
      kind !== "audio" &&
      kind !== "poll" &&
      kind !== "event"
    ) {
      throw new WebChatError("El tipo de mensaje no está permitido.", 400);
    }
    const bodyText =
      typeof body.body === "string" ? body.body.trim().slice(0, 4000) : "";
    if (!bodyText && kind === "text") {
      throw new WebChatError("Escribe un mensaje antes de enviarlo.", 400);
    }
    const payload = isRecord(body.payload) ? body.payload : {};
    if (["file", "image", "audio"].includes(kind)) {
      const attachments = payload.attachments;
      if (!Array.isArray(attachments) || attachments.length < 1 || attachments.length > 10) {
        throw new WebChatError("Adjunta entre 1 y 10 archivos válidos.", 400);
      }
      for (const attachment of attachments) {
        if (
          !isRecord(attachment) ||
          typeof attachment.path !== "string" ||
          !attachment.path.startsWith(`${conversationId}/`)
        ) {
          throw new WebChatError(
            "El archivo no pertenece a esta conversación.",
            400,
          );
        }
      }
    }
    if (kind === "poll") {
      payload.question = requireString(bodyText, "Pregunta de la encuesta", 240);
      payload.options = validatePollOptions(payload.options);
    }
    const message = await insertMessage(context, conversationId, {
      kind,
      body: bodyText,
      payload,
    });
    return { message };
  }

  if (action === "edit-message" || action === "delete-message" || action === "toggle-pin") {
    const messageId = assertUuid(body.messageId, "Mensaje");
    const { data, error } = await context.db
      .from("webchat_messages")
      .select("*")
      .eq("id", messageId)
      .maybeSingle();
    getSupabaseError(error);
    if (!data) throw new WebChatError("No se encontró el mensaje.", 404);
    const message = data as MessageRow;
    await getMembership(context, message.conversation_id);

    if (action === "edit-message" || action === "delete-message") {
      if (message.sender_email !== context.actor.email || message.deleted_at) {
        throw new WebChatError(
          "Solo puedes editar o eliminar tus propios mensajes activos.",
          403,
        );
      }
      if (action === "edit-message") {
        if (message.kind !== "text") {
          throw new WebChatError(
            "Por ahora solo se pueden editar mensajes de texto.",
            400,
          );
        }
        const newBody = requireString(body.body, "Mensaje", 4000);
        const { error: updateError } = await context.db
          .from("webchat_messages")
          .update({ body: newBody, updated_at: new Date().toISOString() })
          .eq("id", messageId);
        getSupabaseError(updateError);
        return { success: true };
      }
      const { error: deleteError } = await context.db
        .from("webchat_messages")
        .update({
          body: "Mensaje eliminado",
          payload: {},
          deleted_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", messageId);
      getSupabaseError(deleteError);
      return { success: true };
    }

    const { error: pinError } = await context.db
      .from("webchat_messages")
      .update({ pinned: body.pinned === true })
      .eq("id", messageId);
    getSupabaseError(pinError);
    return { success: true };
  }

  if (action === "vote") {
    const messageId = assertUuid(body.messageId, "Mensaje");
    const optionId = requireString(body.optionId, "Opción", 80);
    const { data, error } = await context.db
      .from("webchat_messages")
      .select("id,conversation_id,kind,payload")
      .eq("id", messageId)
      .maybeSingle();
    getSupabaseError(error);
    if (!data) throw new WebChatError("No se encontró la encuesta.", 404);
    const poll = data as {
      id: string;
      conversation_id: string;
      kind: string;
      payload: Record<string, unknown>;
    };
    await getMembership(context, poll.conversation_id);
    if (poll.kind !== "poll" || !Array.isArray(poll.payload.options)) {
      throw new WebChatError("Este mensaje no es una encuesta.", 400);
    }
    const options = poll.payload.options as PollOption[];
    if (!options.some((option) => option.id === optionId)) {
      throw new WebChatError("Selecciona una opción de la encuesta.", 400);
    }
    const { error: voteError } = await context.db
      .from("webchat_poll_votes")
      .upsert(
        {
          message_id: messageId,
          voter_email: context.actor.email,
          option_id: optionId,
        },
        { onConflict: "message_id,voter_email" },
      );
    getSupabaseError(voteError);
    return { success: true };
  }

  if (action === "mark-read") {
    const conversationId = assertUuid(body.conversationId, "Conversación");
    await getMembership(context, conversationId);
    const { error } = await context.db
      .from("webchat_members")
      .update({ last_read_at: new Date().toISOString() })
      .eq("conversation_id", conversationId)
      .eq("user_email", context.actor.email);
    getSupabaseError(error);
    return { success: true };
  }

  if (action === "rename-group") {
    const conversationId = assertUuid(body.conversationId, "Conversación");
    const title = requireString(body.title, "Nombre del grupo", 80);
    const [conversation, membership] = await Promise.all([
      getConversation(context, conversationId),
      getMembership(context, conversationId),
    ]);
    if (conversation.kind !== "group" || !membership.is_admin) {
      throw new WebChatError(
        "Solo la persona administradora del grupo puede cambiar su nombre.",
        403,
      );
    }
    const { error } = await context.db
      .from("webchat_conversations")
      .update({ title, updated_at: new Date().toISOString() })
      .eq("id", conversationId);
    getSupabaseError(error);
    return { success: true };
  }

  if (action === "add-group-members") {
    const conversationId = assertUuid(body.conversationId, "Conversación");
    if (!Array.isArray(body.memberEmails)) {
      throw new WebChatError("Selecciona contactos para agregar.", 400);
    }
    const [conversation, membership, currentMembers] = await Promise.all([
      getConversation(context, conversationId),
      getMembership(context, conversationId),
      getConversationMembers(context, conversationId),
    ]);
    if (conversation.kind !== "group" || !membership.is_admin) {
      throw new WebChatError(
        "Solo la persona administradora puede agregar contactos.",
        403,
      );
    }
    const currentEmails = new Set(currentMembers.map((member) => member.user_email));
    const selected = [
      ...new Set(
        body.memberEmails
          .filter((email): email is string => typeof email === "string")
          .map(normalizeWebChatEmail),
      ),
    ].filter((email) => !currentEmails.has(email));
    if (currentMembers.length + selected.length > 50) {
      throw new WebChatError("Un grupo admite hasta 50 participantes.", 400);
    }
    const contacts = selected.map((email) => {
      const contact = context.contacts.find((item) => item.email === email);
      if (!contact) throw new WebChatError("Hay un contacto no válido.", 400);
      return contact;
    });
    await addMembers(
      context,
      conversationId,
      contacts.map((contact) => ({
        email: contact.email,
        name: contact.name,
        role: contact.role,
      })),
    );
    return { success: true };
  }

  if (action === "schedule-event") {
    const conversationId = assertUuid(body.conversationId, "Conversación");
    const [conversation, members] = await Promise.all([
      getConversation(context, conversationId),
      getConversationMembers(context, conversationId),
    ]);
    await getMembership(context, conversationId);
    const title = requireString(body.title, "Título", 120);
    const date = requireString(body.date, "Fecha", 10);
    const time = requireString(body.time, "Hora", 5);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) {
      throw new WebChatError("La fecha u hora no son válidas.", 400);
    }
    const department =
      conversation.department ||
      context.actor.department ||
      "Todos";
    const meetingDetails = isRecord(body.meeting) ? body.meeting : {};
    const participants = members.map((member) => ({
      email: member.user_email,
      name: member.display_name,
      response:
        member.user_email === context.actor.email
          ? ("accepted" as const)
          : ("pending" as const),
      respondedAt:
        member.user_email === context.actor.email ? Date.now() : undefined,
    }));
    const event: AgendaEvent = {
      id: `webchat-${randomUUID()}`,
      date,
      time,
      title,
      description:
        typeof body.description === "string"
          ? body.description.trim().slice(0, 1000)
          : `Agendado desde WebChat · ${conversation.title || conversation.kind}`,
      type: body.eventType === "actividad" ? "actividad" : "reunion",
      department,
      authorName: context.actor.name,
      authorEmail: context.actor.email,
      authorRole: context.actor.role,
      completed: false,
      createdAt: Date.now(),
      participants,
      meeting:
        body.eventType === "actividad"
          ? undefined
          : {
              location:
                typeof meetingDetails.location === "string"
                  ? meetingDetails.location.slice(0, 200)
                  : undefined,
              meetingUrl:
                typeof meetingDetails.meetingUrl === "string"
                  ? meetingDetails.meetingUrl.slice(0, 500)
                  : undefined,
              durationMinutes:
                typeof meetingDetails.durationMinutes === "number"
                  ? Math.max(15, Math.min(480, meetingDetails.durationMinutes))
                  : 60,
            },
    };
    await applyLiveActionAsync({ type: "upsert_agenda_event", event });
    const message = await insertMessage(context, conversationId, {
      kind: "event",
      body: title,
      payload: {
        eventId: event.id,
        date,
        time,
        description: event.description,
        type: event.type,
      },
    });
    return { event, message };
  }

  throw new WebChatError("La acción de WebChat no está permitida.", 400);
}

export async function GET(request: Request) {
  try {
    const context = await getWebChatContext(request);
    const url = new URL(request.url);
    const conversationId = url.searchParams.get("conversationId");
    if (conversationId) {
      const id = assertUuid(conversationId, "Conversación");
      return Response.json({
        ...await getConversationView(context, id),
        actor: context.actor,
      });
    }
    return Response.json({
      actor: context.actor,
      contacts: context.contacts,
      departments: context.departments,
      conversations: await listConversations(context),
    });
  } catch (error) {
    return getErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const context = await getWebChatContext(request);
    const body: unknown = await request.json();
    if (!isRecord(body)) {
      throw new WebChatError("El cuerpo de la solicitud no es válido.", 400);
    }
    return Response.json(await handleAction(context, body));
  } catch (error) {
    return getErrorResponse(error);
  }
}
