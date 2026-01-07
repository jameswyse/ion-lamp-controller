import { NextRequest, NextResponse } from "next/server";
import { getLampManager } from "@/lib/lamp-manager";
import type { ApiResponse, SetMoodRequest, LampTarget } from "@/types/lamp";
import type { MoodName } from "@/lib/ionode";

export async function POST(
  request: NextRequest
): Promise<NextResponse<ApiResponse>> {
  try {
    const body = (await request.json()) as SetMoodRequest;
    const target: LampTarget = body.target || "all";
    const mood: MoodName = body.mood;

    if (!mood) {
      return NextResponse.json(
        { success: false, error: "Mood is required" },
        { status: 400 }
      );
    }

    const manager = getLampManager();
    await manager.setMood(target, mood);

    return NextResponse.json({
      success: true,
      data: { message: `Set mood to ${mood} on ${target}` },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
