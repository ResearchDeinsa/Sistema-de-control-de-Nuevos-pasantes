import { randomUUID } from "node:crypto";
import {
  getErrorResponse,
  getWebChatContext,
  throwIfSupabaseError,
  WebChatError,
} from "@/src/lib/webchat/server";

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "audio/webm",
  "audio/ogg",
  "audio/mpeg",
  "audio/mp4",
  "audio/wav",
  "application/pdf",
  "text/plain",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/zip",
]);

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function safeFileName(name: string): string {
  const cleaned = name
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}._-]/gu, "_")
    .slice(-120);
  return cleaned || "archivo";
}

export async function POST(request: Request) {
  try {
    const context = await getWebChatContext(request);
    const formData = await request.formData();
    const conversationId = formData.get("conversationId");
    const file = formData.get("file");
    if (
      typeof conversationId !== "string" ||
      !UUID_PATTERN.test(conversationId) ||
      !(file instanceof File)
    ) {
      throw new WebChatError("Selecciona una conversación y un archivo válido.", 400);
    }

    const { data: membership, error: membershipError } = await context.db
      .from("webchat_members")
      .select("conversation_id")
      .eq("conversation_id", conversationId)
      .eq("user_email", context.actor.email)
      .maybeSingle();
    throwIfSupabaseError(membershipError);
    if (!membership) {
      throw new WebChatError("No tienes acceso a esta conversación.", 403);
    }

    const contentType = file.type.toLowerCase().split(";")[0];
    if (
      file.size <= 0 ||
      file.size > MAX_FILE_SIZE ||
      !ALLOWED_TYPES.has(contentType)
    ) {
      throw new WebChatError(
        "El archivo debe ser una imagen, audio o documento permitido y pesar hasta 20 MB.",
        400,
      );
    }

    const path = `${conversationId}/${randomUUID()}`;
    const { error } = await context.db.storage
      .from("webchat-files")
      .upload(path, file, {
        contentType,
        cacheControl: "3600",
        upsert: false,
      });
    throwIfSupabaseError(error);

    return Response.json({
      attachment: {
        path,
        name: safeFileName(file.name),
        mimeType: contentType,
        size: file.size,
      },
    });
  } catch (error) {
    return getErrorResponse(error);
  }
}
