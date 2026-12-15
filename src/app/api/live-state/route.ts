import { NextRequest, NextResponse } from "next/server";
import {
  applyLiveActionAsync,
  getLiveStateAsync,
  getStorageHealth,
  resetLiveStateAsync,
  type LiveStateAction,
} from "@/src/lib/state/liveStateStore";

export const dynamic = "force-dynamic";

function buildHeaders() {
  const health = getStorageHealth();
  return {
    "Cache-Control": "no-store, max-age=0",
    "X-Deinsa-Storage": health.backend,
    ...(health.error ? { "X-Deinsa-Storage-Error": health.error } : {}),
  };
}

export async function GET() {
  const state = await getLiveStateAsync();
  return NextResponse.json(state, {
    headers: buildHeaders(),
  });
}

export async function DELETE() {
  const state = await resetLiveStateAsync();
  return NextResponse.json(state, {
    headers: buildHeaders(),
  });
}

export async function POST(request: NextRequest) {
  try {
    const action = (await request.json()) as LiveStateAction;
    if (!action || typeof action.type !== "string") {
      return NextResponse.json(
        { error: "Acción inválida" },
        { status: 400 }
      );
    }
    const updated = await applyLiveActionAsync(action);
    return NextResponse.json(updated, {
      headers: buildHeaders(),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error procesando acción" },
      { status: 500 }
    );
  }
}
