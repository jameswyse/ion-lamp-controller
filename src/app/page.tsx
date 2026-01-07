"use client";

import { useState, useEffect, useCallback } from "react";
import { LampSelector } from "@/components/LampSelector";
import { PowerControls } from "@/components/PowerControls";
import { MoodGrid } from "@/components/MoodGrid";
import { MoodControls } from "@/components/MoodControls";
import { ActivityLog } from "@/components/ActivityLog";
import { useToast } from "@/components/ui/Toast";
import type { LampId, LampTarget, LampState, ApiResponse } from "@/types/lamp";
import type { MoodName } from "@/lib/ionode";

const STORAGE_KEY = "ion-lamp-settings";

interface StoredSettings {
  enabledLamps: Record<LampId, boolean>;
}

function loadSettings(lampIds: LampId[]): StoredSettings {
  if (typeof window === "undefined") {
    // Default: enable all lamps
    const enabledLamps: Record<LampId, boolean> = {};
    lampIds.forEach((id) => {
      enabledLamps[id] = true;
    });
    return { enabledLamps };
  }
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      // Merge with current lamp IDs, defaulting to enabled
      const enabledLamps: Record<LampId, boolean> = {};
      lampIds.forEach((id) => {
        enabledLamps[id] = parsed.enabledLamps?.[id] ?? true;
      });
      return { enabledLamps };
    }
  } catch {
    // Ignore parse errors
  }
  // Default: enable all lamps
  const enabledLamps: Record<LampId, boolean> = {};
  lampIds.forEach((id) => {
    enabledLamps[id] = true;
  });
  return { enabledLamps };
}

function saveSettings(settings: StoredSettings): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export default function Home() {
  const { showToast } = useToast();
  const [lampIds, setLampIds] = useState<LampId[]>([]);
  const [lamps, setLamps] = useState<Record<LampId, LampState>>({});
  const [enabledLamps, setEnabledLamps] = useState<Record<LampId, boolean>>({});
  const [selectedMood, setSelectedMood] = useState<MoodName>("light");
  const [isLoading, setIsLoading] = useState(false);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [lampIdsLoaded, setLampIdsLoaded] = useState(false);

  // Fetch lamp IDs on mount
  useEffect(() => {
    async function fetchLampIds() {
      try {
        const res = await fetch("/api/lamp/ids");
        const data: ApiResponse<{ lampIds: LampId[] }> = await res.json();
        if (data.success && data.data) {
          setLampIds(data.data.lampIds);
          setLampIdsLoaded(true);
        }
      } catch (error) {
        console.error("Failed to fetch lamp IDs:", error);
        // Fallback to default
        setLampIds(["ion"]);
        setLampIdsLoaded(true);
      }
    }
    fetchLampIds();
  }, []);

  // Load settings from localStorage once lamp IDs are loaded
  useEffect(() => {
    if (!lampIdsLoaded || lampIds.length === 0) return;
    const settings = loadSettings(lampIds);
    setEnabledLamps(settings.enabledLamps);
    setSettingsLoaded(true);
  }, [lampIdsLoaded, lampIds]);

  // Fetch lamp status
  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/lamp/status");
      const data: ApiResponse<{ lamps: Record<LampId, LampState> }> =
        await res.json();
      if (data.success && data.data) {
        setLamps(data.data.lamps);
      }
    } catch (error) {
      console.error("Failed to fetch status:", error);
    }
  }, []);

  // Poll for status updates
  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 2000);
    return () => clearInterval(interval);
  }, [fetchStatus]);

  // Auto-connect enabled lamps once settings are loaded
  useEffect(() => {
    if (!settingsLoaded || lampIds.length === 0) return;

    const lampsToConnect: LampId[] = lampIds.filter((id) => enabledLamps[id]);

    if (lampsToConnect.length > 0) {
      // Connect to each enabled lamp individually with a small delay to avoid BLE scanning conflicts
      lampsToConnect.forEach((id, index) => {
        setTimeout(() => {
          fetch("/api/lamp/connect", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ target: id }),
          }).catch((err) => {
            console.error(`Failed to connect to ${id}:`, err);
          });
        }, index * 1000); // Stagger connections by 1 second to avoid BLE conflicts
      });
    }
    // Only run once when settings are first loaded
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingsLoaded, lampIds]);

  // Get target based on enabled lamps (always sync all enabled lamps)
  const getActiveTarget = useCallback((): LampTarget => {
    const enabledIds = lampIds.filter((id) => enabledLamps[id]);

    if (enabledIds.length === 0) {
      return "all"; // Fallback
    } else if (enabledIds.length === lampIds.length) {
      return "all";
    } else if (enabledIds.length === 1) {
      return enabledIds[0];
    } else {
      // Multiple but not all - use "all" to sync all enabled lamps
      // The API will filter to only enabled lamps
      return "all";
    }
  }, [enabledLamps, lampIds]);

  // Check if any enabled lamp is connected
  const isConnected = useCallback(() => {
    return lampIds.some(
      (id) => enabledLamps[id] && lamps[id]?.status === "connected"
    );
  }, [lamps, enabledLamps, lampIds]);

  // Check if any enabled lamp is on
  const isOn = useCallback(() => {
    return lampIds.some(
      (id) => enabledLamps[id] && lamps[id]?.currentMood !== "off"
    );
  }, [lamps, enabledLamps, lampIds]);

  // API call helper
  const apiCall = useCallback(
    async (endpoint: string, body: object) => {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/lamp/${endpoint}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data: ApiResponse = await res.json();
        if (!data.success) {
          console.error(`API error: ${data.error}`);
          showToast("error", data.error || "An error occurred");
        }
        await fetchStatus();
      } catch (error) {
        const message = error instanceof Error ? error.message : "Connection failed";
        console.error(`Failed to call ${endpoint}:`, error);
        showToast("error", message);
      } finally {
        setIsLoading(false);
      }
    },
    [fetchStatus, showToast]
  );

  // Handle lamp toggle (enable/disable)
  const handleToggleLamp = useCallback(
    async (id: LampId, enabled: boolean) => {
      const newEnabledLamps = { ...enabledLamps, [id]: enabled };
      setEnabledLamps(newEnabledLamps);
      saveSettings({ enabledLamps: newEnabledLamps });

      if (enabled) {
        await apiCall("connect", { target: id });
      } else {
        await apiCall("disconnect", { target: id });
      }
    },
    [enabledLamps, apiCall]
  );

  // Handlers
  const handleTurnOn = useCallback(() => {
    apiCall("mood", { target: getActiveTarget(), mood: "light" });
    setSelectedMood("light");
  }, [apiCall, getActiveTarget]);

  const handleTurnOff = useCallback(() => {
    apiCall("mood", { target: getActiveTarget(), mood: "off" });
    setSelectedMood("off");
  }, [apiCall, getActiveTarget]);

  const handleSelectMood = useCallback(
    (mood: MoodName) => {
      setSelectedMood(mood);
      apiCall("mood", { target: getActiveTarget(), mood });
    },
    [apiCall, getActiveTarget]
  );

  const handleConfigChange = useCallback(
    (option: string, value?: number, hue?: number, saturation?: number) => {
      const body: Record<string, unknown> = {
        target: getActiveTarget(),
        mood: selectedMood,
        option,
      };

      if (hue !== undefined && saturation !== undefined) {
        body.hue = hue;
        body.saturation = saturation;
      } else if (value !== undefined) {
        body.value = value;
      }

      apiCall("config", body);
    },
    [apiCall, getActiveTarget, selectedMood]
  );

  return (
    <main className="min-h-screen bg-gradient-to-b from-gray-900 to-black">
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <header className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">
            ION Lamp Controller
          </h1>
          <p className="text-gray-400">Control your ION Bluetooth LED lamps</p>
        </header>

        {/* Main controls container */}
        <div className="flex flex-col gap-6">
          {/* Lamp Selector with Connection Management */}
          <section className="bg-gray-900/50 rounded-2xl p-6 border border-gray-800">
            <LampSelector
              lamps={lamps}
              enabledLamps={enabledLamps}
              onToggleLamp={handleToggleLamp}
            />
          </section>

          {/* Power Controls */}
          <section className="bg-gray-900/50 rounded-2xl p-6 border border-gray-800">
            <PowerControls
              isOn={isOn()}
              isConnected={isConnected()}
              activeLampCount={
                Object.values(enabledLamps).filter(Boolean).length
              }
              onTurnOn={handleTurnOn}
              onTurnOff={handleTurnOff}
            />
          </section>

          {/* Mood Grid */}
          <section className="bg-gray-900/50 rounded-2xl p-6 border border-gray-800">
            <MoodGrid
              selectedMood={selectedMood}
              onSelectMood={handleSelectMood}
              disabled={!isConnected() || isLoading}
            />
          </section>

          {/* Mood Controls */}
          {selectedMood !== "off" && (
            <section className="bg-gray-900/50 rounded-2xl p-6 border border-gray-800">
              <MoodControls
                key={selectedMood}
                mood={selectedMood}
                onConfigChange={handleConfigChange}
                disabled={!isConnected() || isLoading}
              />
            </section>
          )}

          {/* Activity Log */}
          <ActivityLog />
        </div>

      </div>
    </main>
  );
}
