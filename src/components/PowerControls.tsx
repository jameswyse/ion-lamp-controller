"use client";

interface PowerControlsProps {
  isOn: boolean;
  isConnected: boolean;
  activeLampCount?: number;
  onTurnOn: () => void;
  onTurnOff: () => void;
}

export function PowerControls({
  isOn,
  isConnected,
  activeLampCount = 1,
  onTurnOn,
  onTurnOff,
}: PowerControlsProps) {
  const handleToggle = () => {
    if (!isConnected) return;
    if (isOn) {
      onTurnOff();
    } else {
      onTurnOn();
    }
  };

  const lampWord = activeLampCount === 1 ? "Lamp" : "Lamps";

  return (
    <div className="flex flex-col items-center gap-4">
      <label className="text-sm font-medium text-gray-400">Power</label>

      {/* Large toggle switch */}
      <button
        onClick={handleToggle}
        disabled={!isConnected}
        className={`
          relative w-48 h-24 rounded-full transition-all duration-300 ease-in-out
          ${
            isConnected
              ? isOn
                ? "bg-gradient-to-r from-green-600 to-green-500 shadow-lg shadow-green-500/30"
                : "bg-gradient-to-r from-gray-700 to-gray-600"
              : "bg-gray-800 cursor-not-allowed opacity-50"
          }
        `}
        aria-label={isOn ? "Turn off" : "Turn on"}
      >
        {/* Track labels */}
        <span
          className={`
            absolute left-5 top-1/2 -translate-y-1/2 text-sm font-bold uppercase tracking-wide
            transition-opacity duration-300
            ${isOn ? "opacity-100 text-white" : "opacity-40 text-gray-400"}
          `}
        >
          On
        </span>
        <span
          className={`
            absolute right-5 top-1/2 -translate-y-1/2 text-sm font-bold uppercase tracking-wide
            transition-opacity duration-300
            ${!isOn ? "opacity-100 text-white" : "opacity-40 text-gray-400"}
          `}
        >
          Off
        </span>

        {/* Sliding thumb */}
        <span
          className={`
            absolute top-2 w-20 h-20 rounded-full
            flex items-center justify-center
            transition-all duration-300 ease-in-out
            ${
              isConnected
                ? isOn
                  ? "left-[calc(100%-5.5rem)] bg-white shadow-lg"
                  : "left-2 bg-gray-400 shadow-md"
                : "left-2 bg-gray-600"
            }
          `}
        >
          {/* Power icon - standard IEC 5009 power symbol */}
          <svg
            className={`w-10 h-10 transition-colors duration-300 ${
              isConnected
                ? isOn
                  ? "text-green-500"
                  : "text-gray-600"
                : "text-gray-700"
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            strokeWidth={2.5}
            strokeLinecap="round"
          >
            {/* Vertical line */}
            <path d="M12 3v8" />
            {/* Arc (open circle) */}
            <path d="M18.36 6.64A9 9 0 1 1 5.64 6.64" />
          </svg>
        </span>
      </button>

      {/* Status text */}
      <span
        className={`text-sm font-medium ${
          isConnected
            ? isOn
              ? "text-green-400"
              : "text-gray-500"
            : "text-gray-600"
        }`}
      >
        {!isConnected
          ? "Not connected"
          : isOn
            ? `${lampWord} on`
            : `${lampWord} off`}
      </span>
    </div>
  );
}
