import { NextResponse } from "next/server";
import { getAdminSession } from "@/src/lib/auth/adminSession";
import {
  applyLiveActionAsync,
  getLiveStateAsync,
} from "@/src/lib/state/liveStateStore";
import { syncZoomMeetingHistory } from "@/src/lib/zoom/zoomApiClient";
import {
  STATIC_ZOOM_MEETING_ID,
  STATIC_ZOOM_MEETING_URL,
} from "@/src/lib/zoom/zoomHistory";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "Acceso restringido a líderes y SuperAdmin." },
      { status: 401 }
    );
  }

  const state = await getLiveStateAsync();
  return NextResponse.json({
    ok: true,
    syncStatus: state.zoomSyncStatus || {
      meetingId: STATIC_ZOOM_MEETING_ID,
      meetingUrl: STATIC_ZOOM_MEETING_URL,
      configured: Boolean(
        process.env.ZOOM_ACCOUNT_ID &&
          process.env.ZOOM_CLIENT_ID &&
          process.env.ZOOM_CLIENT_SECRET
      ),
      instancesCount: 0,
      segmentsCount: (state.zoomSegments || []).length,
    },
    segments: state.zoomSegments || [],
    aliases: state.zoomPersonAliases || {},
  });
}

export async function POST() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "Acceso restringido a líderes y SuperAdmin." },
      { status: 401 }
    );
  }

  const syncResult = await syncZoomMeetingHistory();

  if (syncResult.segments.length > 0) {
    await applyLiveActionAsync({
      type: "upsert_zoom_segments",
      segments: syncResult.segments,
      replaceSource: "zoom_api",
    });
  }

  const stateBefore = await getLiveStateAsync();
  const updatedState = await applyLiveActionAsync({
    type: "update_zoom_sync_status",
    status: {
      meetingId: syncResult.meetingId,
      meetingUrl: syncResult.meetingUrl,
      configured: syncResult.configured,
      hostEmail: syncResult.hostEmail,
      lastCheckedAt: Date.now(),
      lastSuccessAt: syncResult.ok
        ? Date.now()
        : stateBefore.zoomSyncStatus?.lastSuccessAt,
      lastError: syncResult.error || null,
      requiresPaidApiPlan: syncResult.requiresPaidApiPlan,
      instancesCount: syncResult.instancesCount,
      segmentsCount: (stateBefore.zoomSegments || []).length,
    },
  });

  return NextResponse.json({
    ok: syncResult.ok,
    configured: syncResult.configured,
    requiresPaidApiPlan: Boolean(syncResult.requiresPaidApiPlan),
    error: syncResult.error || null,
    syncStatus: updatedState.zoomSyncStatus,
    segments: updatedState.zoomSegments || [],
  });
}
