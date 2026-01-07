"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type { LogEntry, LogLevel } from "@/lib/activity-log";

interface ActivityLogProps {
  className?: string;
}

const LEVEL_STYLES: Record<LogLevel, { bg: string; text: string; icon: string }> = {
  info: { bg: "bg-gray-800", text: "text-gray-400", icon: "ℹ" },
  error: { bg: "bg-red-900/30", text: "text-red-400", icon: "✗" },
  command: { bg: "bg-blue-900/30", text: "text-blue-400", icon: "→" },
  response: { bg: "bg-purple-900/30", text: "text-purple-400", icon: "←" },
  success: { bg: "bg-green-900/30", text: "text-green-400", icon: "✓" },
};

function formatTime(timestamp: string): string {
  const date = new Date(timestamp);
  return date.toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function ActivityLog({ className = "" }: ActivityLogProps) {
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [isAutoScroll, setIsAutoScroll] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastIdRef = useRef<number>(0);

  const fetchLogs = useCallback(async () => {
    try {
      const isFirstFetch = lastIdRef.current === 0;
      const url = isFirstFetch
        ? "/api/lamp/logs"
        : `/api/lamp/logs?afterId=${lastIdRef.current}`;

      const response = await fetch(url);
      const data = await response.json();

      if (data.success && data.data?.entries) {
        const newEntries = data.data.entries as LogEntry[];
        if (newEntries.length > 0) {
          lastIdRef.current = newEntries[newEntries.length - 1].id;

          setEntries((prev) => {
            // If this was the first fetch, replace entirely
            if (isFirstFetch) {
              return newEntries;
            }
            // Otherwise append new entries and keep only last 100
            const combined = [...prev, ...newEntries];
            return combined.slice(-100);
          });
        }
      }
    } catch (err) {
      console.error("Failed to fetch logs:", err);
    }
  }, []);

  useEffect(() => {
    // Initial fetch
    fetchLogs();

    // Poll every second
    const interval = setInterval(fetchLogs, 1000);

    return () => clearInterval(interval);
  }, [fetchLogs]);

  useEffect(() => {
    // Auto-scroll to bottom when new entries arrive
    if (isAutoScroll && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [entries, isAutoScroll]);

  const handleScroll = () => {
    if (!scrollRef.current) return;

    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
    const isAtBottom = scrollHeight - scrollTop - clientHeight < 50;
    setIsAutoScroll(isAtBottom);
  };

  const clearLogs = async () => {
    try {
      await fetch("/api/lamp/logs", { method: "DELETE" });
      setEntries([]);
      lastIdRef.current = 0;
    } catch (err) {
      console.error("Failed to clear logs:", err);
    }
  };

  return (
    <div
      className={`flex flex-col bg-gray-900/50 rounded-2xl border border-gray-800 ${className}`}
    >
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <h3 className="text-sm font-medium text-gray-400">Activity Log</h3>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsAutoScroll(!isAutoScroll)}
            className={`
              px-2 py-1 text-xs rounded transition-colors
              ${isAutoScroll
                ? "bg-blue-600/30 text-blue-400"
                : "bg-gray-700 text-gray-400 hover:bg-gray-600"
              }
            `}
          >
            Auto-scroll {isAutoScroll ? "ON" : "OFF"}
          </button>
          <button
            onClick={clearLogs}
            className="px-2 py-1 text-xs rounded bg-gray-700 text-gray-400 hover:bg-gray-600 transition-colors"
          >
            Clear
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-2 space-y-1 min-h-[200px] max-h-[300px] font-mono text-xs"
      >
        {entries.length === 0 ? (
          <div className="text-gray-600 text-center py-4">
            No activity yet. Connect to a lamp to see logs.
          </div>
        ) : (
          entries.map((entry) => {
            const style = LEVEL_STYLES[entry.level];
            return (
              <div
                key={entry.id}
                className={`flex items-start gap-2 px-2 py-1 rounded ${style.bg}`}
              >
                <span className={`${style.text} w-4 text-center flex-shrink-0`}>
                  {style.icon}
                </span>
                <span className="text-gray-500 flex-shrink-0">
                  {formatTime(entry.timestamp)}
                </span>
                <span className="text-gray-400 flex-shrink-0 font-semibold min-w-[50px]">
                  [{entry.lamp}]
                </span>
                <span className={style.text}>{entry.message}</span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
