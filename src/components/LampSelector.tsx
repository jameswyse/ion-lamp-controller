"use client";

import type { LampId, LampState } from "@/types/lamp";

interface LampSelectorProps {
  lamps: Record<LampId, LampState>;
  enabledLamps: Record<LampId, boolean>;
  onToggleLamp: (id: LampId, enabled: boolean) => void;
}

const STATUS_STYLES = {
  disconnected: {
    dot: "bg-gray-400",
    text: "text-gray-400",
    label: "Off",
  },
  connecting: {
    dot: "bg-yellow-400 animate-pulse",
    text: "text-yellow-400",
    label: "Connecting...",
  },
  connected: {
    dot: "bg-green-500",
    text: "text-green-400",
    label: "Connected",
  },
  error: {
    dot: "bg-red-500",
    text: "text-red-400",
    label: "Error",
  },
};

function getStatusLabel(lamp: LampState, enabled: boolean): string {
  if (!enabled) return "Off";
  if (lamp.status === "error" && lamp.error) return lamp.error;
  if (lamp.status === "disconnected") return "Waiting to connect...";
  return STATUS_STYLES[lamp.status].label;
}

function LampToggle({
  lamp,
  enabled,
  onToggle,
}: {
  lamp: LampState;
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
}) {
  const status = STATUS_STYLES[lamp.status];
  const isConnecting = lamp.status === "connecting";
  const statusLabel = getStatusLabel(lamp, enabled);

  return (
    <div className="flex items-center justify-between p-3 bg-gray-800/50 rounded-xl">
      <div className="flex items-center gap-3">
        <span className={`w-3 h-3 rounded-full ${enabled ? status.dot : "bg-gray-600"}`} />
        <div className="flex flex-col">
          <span className="font-medium text-white">{lamp.name}</span>
          <span className={`text-xs ${enabled ? status.text : "text-gray-500"}`}>
            {statusLabel}
          </span>
        </div>
      </div>

      <button
        onClick={() => onToggle(!enabled)}
        disabled={isConnecting}
        className={`
          relative w-14 h-7 rounded-full transition-all
          ${enabled ? "bg-blue-600" : "bg-gray-600"}
          ${isConnecting ? "opacity-50 cursor-wait" : "cursor-pointer"}
        `}
        aria-label={`${enabled ? "Disable" : "Enable"} ${lamp.name}`}
      >
        <span
          className={`
            absolute top-1 w-5 h-5 rounded-full bg-white transition-all shadow
            ${enabled ? "left-8" : "left-1"}
          `}
        />
      </button>
    </div>
  );
}

export function LampSelector({
  lamps,
  enabledLamps,
  onToggleLamp,
}: LampSelectorProps) {
  const lampIds: LampId[] = Object.keys(lamps);
  const enabledCount = lampIds.filter((id) => enabledLamps[id]).length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-gray-400">Lamps</label>
        {enabledCount > 1 && (
          <span className="text-xs text-blue-400">
            Synced
          </span>
        )}
      </div>

      <div className="flex flex-col gap-2">
        {lampIds.map((id) => (
          <LampToggle
            key={id}
            lamp={lamps[id]}
            enabled={enabledLamps[id]}
            onToggle={(enabled) => onToggleLamp(id, enabled)}
          />
        ))}
      </div>
    </div>
  );
}
