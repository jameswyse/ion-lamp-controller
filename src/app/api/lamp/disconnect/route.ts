import { NextRequest, NextResponse } from "next/server";
import { getLampManager } from "@/lib/lamp-manager";
import type { ApiResponse, DisconnectRequest, LampTarget } from "@/types/lamp";

export async function POST(
  request: NextRequest
): Promise<NextResponse<ApiResponse>> {
  try {
    const body = (await request.json()) as DisconnectRequest;
    const target: LampTarget = body.target || "all";

    const manager = getLampManager();
    await manager.disconnect(target);

    return NextResponse.json({
      success: true,
      data: { message: `Disconnected from ${target}` },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
