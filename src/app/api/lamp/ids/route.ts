import { NextResponse } from "next/server";
import { getLampManager } from "@/lib/lamp-manager";
import type { ApiResponse } from "@/types/lamp";

export async function GET(): Promise<NextResponse<ApiResponse<{ lampIds: string[] }>>> {
  try {
    const manager = getLampManager();
    const lampIds = manager.getLampIds();

    return NextResponse.json({
      success: true,
      data: { lampIds },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
