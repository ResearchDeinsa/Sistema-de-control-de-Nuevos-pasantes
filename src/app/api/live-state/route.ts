import { NextRequest, NextResponse } from "next/server";
import {
  applyLiveActionAsync,
  getLicitacionesSliceAsync,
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

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const only = searchParams.get("only");
  if (only === "licitaciones") {
    const slice = await getLicitacionesSliceAsync();
    return NextResponse.json(slice, {
      headers: buildHeaders(),
    });
  }

  const lite = searchParams.get("lite") === "1";
  const sinceVersionRaw = searchParams.get("sinceVersion");
  const sinceVersion = sinceVersionRaw ? Number(sinceVersionRaw) : 0;

  const state = await getLiveStateAsync({ includeHeavy: !lite });
  if (
    lite &&
    sinceVersion > 0 &&
    state.version === sinceVersion
  ) {
    return NextResponse.json(
      {
        unchanged: true,
        version: state.version,
        updatedAt: state.updatedAt,
        lastResetAt: state.lastResetAt,
        licitacionesVersion: state.licitacionesVersion,
      },
      {
        headers: buildHeaders(),
      }
    );
  }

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
