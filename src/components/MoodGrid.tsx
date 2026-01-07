"use client";

import { MOOD_CONFIGS, type MoodConfig } from "@/lib/mood-configs";
import type { MoodName } from "@/lib/ionode";

interface MoodGridProps {
  selectedMood: MoodName;
  onSelectMood: (mood: MoodName) => void;
  disabled?: boolean;
}

function MoodButton({
  config,
  isSelected,
  onClick,
  disabled,
}: {
  config: MoodConfig;
  isSelected: boolean;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`
        flex flex-col items-center justify-center gap-1 p-3 rounded-xl transition-all
        ${
          isSelected
            ? "bg-blue-600 text-white shadow-lg shadow-blue-500/25 scale-105"
            : disabled
              ? "bg-gray-800/50 text-gray-600 cursor-not-allowed"
              : "bg-gray-800 text-gray-300 hover:bg-gray-700 hover:scale-102"
        }
      `}
      title={config.description}
    >
      <span className="text-2xl">{config.icon}</span>
      <span className="text-xs font-medium truncate w-full text-center">
        {config.label}
      </span>
    </button>
  );
}

export function MoodGrid({
  selectedMood,
  onSelectMood,
  disabled,
}: MoodGridProps) {
  // Filter out "off" mood - it's handled by the power controls
  const otherMoods = MOOD_CONFIGS.filter((c) => c.name !== "off");

  return (
    <div className="flex flex-col gap-4">
      <label className="text-sm font-medium text-gray-400">Moods</label>
      <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2">
        {otherMoods.map((config) => (
          <MoodButton
            key={config.name}
            config={config}
            isSelected={selectedMood === config.name}
            onClick={() => onSelectMood(config.name)}
            disabled={disabled}
          />
        ))}
      </div>
    </div>
  );
}
