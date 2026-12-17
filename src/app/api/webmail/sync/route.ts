import { NextResponse } from "next/server";
import { syncWebmailReadOnly } from "@/src/lib/licitaciones/imapClient";
import {
  applyLiveActionAsync,
  getLiveStateAsync,
} from "@/src/lib/state/liveStateStore";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

let inFlightSync: Promise<NextResponse> | null = null;

async function runSyncOnce(): Promise<NextResponse> {
  try {
    const stateBefore = await getLiveStateAsync();
    const seenEmailKeys = stateBefore.webmailSyncStatus?.seenEmailKeys || [];

    const syncResult = await syncWebmailReadOnly({
      seenEmailKeys,
    });

    if (syncResult.newLicitaciones.length > 0) {
      await applyLiveActionAsync({
        type: "import_licitaciones",
        items: syncResult.newLicitaciones,
      });
    }

    const mergedSeen = Array.from(
      new Set([...seenEmailKeys, ...syncResult.newSeenKeys])
    ).slice(-500);

    const shouldPreservePriorConfig =
      !syncResult.configured && Boolean(stateBefore.webmailSyncStatus?.configured);

    const updatedState = shouldPreservePriorConfig
      ? stateBefore
      : await applyLiveActionAsync({
          type: "update_webmail_sync_status",
          status: {
            host: syncResult.host,
            port: syncResult.port,
            userEmail: syncResult.userEmail,
            configured: syncResult.configured,
            lastCheckedAt: Date.now(),
            lastSuccessAt: syncResult.ok
              ? Date.now()
              : stateBefore.webmailSyncStatus?.lastSuccessAt,
            lastError: syncResult.error || null,
            inboxCount: syncResult.ok
              ? syncResult.inboxCount
              : stateBefore.webmailSyncStatus?.inboxCount || 0,
            spamCount: syncResult.ok
              ? syncResult.spamCount
              : stateBefore.webmailSyncStatus?.spamCount || 0,
            lastInboxSubject:
              syncResult.lastInboxSubject ||
              stateBefore.webmailSyncStatus?.lastInboxSubject,
            lastSpamSubject:
              syncResult.lastSpamSubject ||
              stateBefore.webmailSyncStatus?.lastSpamSubject,
            seenEmailKeys: mergedSeen,
          },
        });

    return NextResponse.json({
      ok: syncResult.ok,
      configured: syncResult.configured,
      inboxCount: syncResult.inboxCount,
      spamCount: syncResult.spamCount,
      importedCount: syncResult.newLicitaciones.length,
      error: syncResult.error || null,
      state: updatedState,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Error consultando Webmail en modo solo lectura.",
      },
      { status: 500 }
    );
  }
}

export async function POST() {
  if (!inFlightSync) {
    inFlightSync = runSyncOnce().finally(() => {
      inFlightSync = null;
    });
  }
  const response = await inFlightSync;
  return response.clone();
}
