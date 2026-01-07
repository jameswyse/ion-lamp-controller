import { NextResponse } from "next/server";
import { getLampManager } from "@/lib/lamp-manager";
import type { ApiResponse, LampStatusResponse } from "@/types/lamp";

export async function GET(): Promise<
  NextResponse<ApiResponse<LampStatusResponse>>
> {
  try {
    const manager = getLampManager();
    const lamps = manager.getStates();

    return NextResponse.json({
      success: true,
      data: { lamps },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
