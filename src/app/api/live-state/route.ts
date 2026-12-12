import { NextRequest, NextResponse } from "next/server";
import {
  applyLiveActionAsync,
  getLiveStateAsync,
  resetLiveStateAsync,
  type LiveStateAction,
} from "@/src/lib/state/liveStateStore";

export const dynamic = "force-dynamic";

export async function GET() {
  const state = await getLiveStateAsync();
  return NextResponse.json(state, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}

export async function DELETE() {
  const state = await resetLiveStateAsync();
  return NextResponse.json(state, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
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
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error procesando acción" },
      { status: 500 }
    );
  }
}
