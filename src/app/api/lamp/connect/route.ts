import { NextRequest, NextResponse } from "next/server";
import { getLampManager } from "@/lib/lamp-manager";
import type { ApiResponse, ConnectRequest, LampTarget } from "@/types/lamp";

export async function POST(
  request: NextRequest
): Promise<NextResponse<ApiResponse>> {
  console.log("[API /lamp/connect] Received connect request");

  try {
    const body = (await request.json()) as ConnectRequest;
    const target: LampTarget = body.target || "all";
    console.log(`[API /lamp/connect] Target: ${target}`);

    const manager = getLampManager();
    console.log("[API /lamp/connect] Got LampManager, calling connect...");

    await manager.connect(target);
    console.log("[API /lamp/connect] Connect call completed");

    return NextResponse.json({
      success: true,
      data: { message: `Connecting to ${target}` },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error(`[API /lamp/connect] Error: ${message}`, error);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
