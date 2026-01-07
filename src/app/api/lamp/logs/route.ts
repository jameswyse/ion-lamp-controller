import { NextRequest, NextResponse } from "next/server";
import { activityLog, type LogEntry } from "@/lib/activity-log";

export interface LogsResponse {
  success: boolean;
  data?: {
    entries: LogEntry[];
  };
  error?: string;
}

export async function GET(
  request: NextRequest
): Promise<NextResponse<LogsResponse>> {
  try {
    // Check for afterId parameter for incremental updates
    const afterId = request.nextUrl.searchParams.get("afterId");

    let entries: LogEntry[];
    if (afterId) {
      entries = activityLog.getSince(parseInt(afterId, 10));
    } else {
      entries = activityLog.getAll();
    }

    return NextResponse.json({
      success: true,
      data: { entries },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

export async function DELETE(): Promise<NextResponse<LogsResponse>> {
  try {
    activityLog.clear();
    return NextResponse.json({
      success: true,
      data: { entries: [] },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
