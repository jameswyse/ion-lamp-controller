import { NextRequest, NextResponse } from "next/server";
import { getLampManager } from "@/lib/lamp-manager";
import type {
  ApiResponse,
  SetMoodConfigRequest,
  LampTarget,
} from "@/types/lamp";
import type { MoodName } from "@/lib/ionode";

export async function POST(
  request: NextRequest
): Promise<NextResponse<ApiResponse>> {
  try {
    const body = (await request.json()) as SetMoodConfigRequest;
    const target: LampTarget = body.target || "all";
    const mood: MoodName = body.mood;
    const option: string = body.option;

    if (!mood || !option) {
      return NextResponse.json(
        { success: false, error: "Mood and option are required" },
        { status: 400 }
      );
    }

    const manager = getLampManager();

    // Check if this is a color config (has hue and saturation)
    if (body.hue !== undefined && body.saturation !== undefined) {
      await manager.setMoodConfigColor(
        target,
        mood,
        option,
        body.hue,
        body.saturation
      );
    }
    // Check if this is a value config (sliders, toggles, presets)
    else if (body.value !== undefined) {
      await manager.setMoodConfigValue(target, mood, option, body.value);
    } else {
      return NextResponse.json(
        { success: false, error: "Either value or hue/saturation must be provided" },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      data: { message: `Set ${option} on ${mood} for ${target}` },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
