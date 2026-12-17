import { NextRequest, NextResponse } from "next/server";
import { buildLicitacionesFromPdf } from "@/src/lib/licitaciones/pdfParser";
import {
  applyLiveActionAsync,
  getLiveStateAsync,
} from "@/src/lib/state/liveStateStore";
import type { LicitacionSourceFolder } from "@/src/services/adminTypes";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const folderRaw = String(formData.get("sourceFolder") || "PDF_MANUAL");
    const sourceFolder: LicitacionSourceFolder =
      folderRaw === "INBOX" || folderRaw === "SPAM" ? folderRaw : "PDF_MANUAL";
    const fromEmail = String(formData.get("fromEmail") || "").trim() || undefined;
    const emailSubject =
      String(formData.get("emailSubject") || "").trim() || undefined;

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Adjunta un archivo PDF válido." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    if (buffer.length === 0) {
      return NextResponse.json(
        { error: "El archivo PDF está vacío." },
        { status: 400 }
      );
    }

    // Guardar dataUrl solo si el PDF es <= 650 KB para no sobrecargar el estado compartido
    const pdfDataUrl =
      buffer.length <= 650 * 1024
        ? `data:application/pdf;base64,${buffer.toString("base64")}`
        : undefined;

    await getLiveStateAsync();

    const parsedItems = buildLicitacionesFromPdf({
      buffer,
      fileName: file.name || "licitacion.pdf",
      sourceFolder,
      fromEmail,
      emailSubject,
      pdfDataUrl,
    });

    const updatedState = await applyLiveActionAsync({
      type: "import_licitaciones",
      items: parsedItems,
    });

    return NextResponse.json({
      ok: true,
      importedCount: parsedItems.length,
      imported: parsedItems,
      state: updatedState,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Error procesando el PDF de licitación.",
      },
      { status: 500 }
    );
  }
}
