/**
 * Lamp Manager - Server-side singleton for managing ION lamp connections
 *
 * This module maintains persistent connections to ION lamps and provides
 * a unified interface for controlling them.
 */

import { Ion, createLamp, type MoodName, type RGB } from "./ionode";
import type { LampId, LampTarget, LampState } from "@/types/lamp";
import { getMoodConfig, type MoodControl } from "./mood-configs";
import { activityLog } from "./activity-log";

/**
 * Parse LAMP_NAMES environment variable.
 * Supports comma-separated list: "ion,ion2,bedroom,livingroom"
 * Falls back to "ion" if not set.
 */
function parseLampNames(): Map<LampId, string> {
  const lampNamesEnv = process.env.LAMP_NAMES || "ion";
  const names = lampNamesEnv
    .split(",")
    .map((name) => name.trim())
    .filter((name) => name.length > 0);

  if (names.length === 0) {
    // Fallback to default
    return new Map([["ion", "ion"]]);
  }

  // Create map: ID -> Name
  // ID is the name itself (normalized)
  const lampMap = new Map<LampId, string>();
  names.forEach((name) => {
    // Use the name as the ID (normalized to lowercase with hyphens)
    const id = name.toLowerCase().replace(/\s+/g, "-");
    lampMap.set(id, name);
  });

  return lampMap;
}

class LampManager {
  private static instance: LampManager | null = null;
  private lamps: Map<LampId, Ion> = new Map();
  private states: Map<LampId, LampState> = new Map();
  private lampNames: Map<LampId, string>;
  private initialized: boolean = false;

  private constructor() {
    // Parse lamp names from environment
    this.lampNames = parseLampNames();

    // Initialize states for all configured lamps
    for (const [id, name] of this.lampNames.entries()) {
      this.states.set(id, {
        id,
        name,
        status: "disconnected",
        currentMood: "off",
      });
    }
  }

  static getInstance(): LampManager {
    if (!LampManager.instance) {
      LampManager.instance = new LampManager();
    }
    return LampManager.instance;
  }

  /**
   * Initialize lamp instances (lazy initialization)
   */
  private initializeLamps(): void {
    if (this.initialized) {
      return;
    }

    activityLog.info("System", "Initializing lamp manager...");
    const lampIds = Array.from(this.lampNames.keys());

    for (const id of lampIds) {
      const lampName = this.lampNames.get(id)!;
      const lamp = createLamp(lampName);

      // Set up event handlers
      lamp.on("discovered", () => {
        this.updateState(id, { status: "connecting" });
      });

      lamp.on("connected", () => {
        this.updateState(id, { status: "connecting" });
      });

      lamp.on("ready", () => {
        this.updateState(id, { status: "connected", error: undefined });
      });

      lamp.on("disconnected", () => {
        this.updateState(id, { status: "disconnected" });
      });

      lamp.on("error", (err: Error) => {
        const errorMessage = err?.message || String(err) || "Unknown error";
        this.updateState(id, { status: "error", error: errorMessage });
      });

      lamp.on("mood_changed", (mood: MoodName) => {
        this.updateState(id, { currentMood: mood });
      });

      lamp.setAutoReconnect(true);
      this.lamps.set(id, lamp);
    }

    this.initialized = true;
    activityLog.info("System", "Lamp manager initialized");
  }

  private updateState(id: LampId, updates: Partial<LampState>): void {
    const current = this.states.get(id);
    if (current) {
      this.states.set(id, { ...current, ...updates });
    }
  }

  private getTargetLamps(target: LampTarget): LampId[] {
    if (target === "all") {
      return Array.from(this.lampNames.keys());
    }
    return [target];
  }

  /**
   * Find a control configuration for a mood
   */
  private findControl(mood: MoodName, controlName: string): MoodControl | undefined {
    const moodConfig = getMoodConfig(mood);
    if (!moodConfig) return undefined;
    return moodConfig.controls.find((c) => c.name === controlName);
  }

  /**
   * Get all available lamp IDs
   */
  getLampIds(): LampId[] {
    return Array.from(this.lampNames.keys());
  }

  /**
   * Get current state of all lamps
   */
  getStates(): Record<LampId, LampState> {
    const result: Record<LampId, LampState> = {};
    for (const id of this.lampNames.keys()) {
      const state = this.states.get(id);
      if (state) {
        result[id] = state;
      }
    }
    return result;
  }

  /**
   * Get state of a specific lamp
   */
  getState(id: LampId): LampState | undefined {
    return this.states.get(id);
  }

  /**
   * Connect to lamp(s)
   */
  async connect(target: LampTarget): Promise<void> {
    this.initializeLamps();

    const targets = this.getTargetLamps(target);
    activityLog.info("System", `Connecting to: ${targets.join(", ")}`);

    const promises: Promise<void>[] = [];

    for (const id of targets) {
      const lamp = this.lamps.get(id);
      if (lamp && !lamp.isConnected()) {
        this.updateState(id, { status: "connecting" });
        promises.push(
          lamp.connect().catch((err) => {
            activityLog.error(id, `Connection failed: ${err.message}`);
            this.updateState(id, { status: "error", error: err.message });
          })
        );
      }
    }

    await Promise.all(promises);
  }

  /**
   * Disconnect from lamp(s)
   */
  async disconnect(target: LampTarget): Promise<void> {
    const targets = this.getTargetLamps(target);
    activityLog.info("System", `Disconnecting: ${targets.join(", ")}`);

    const promises: Promise<void>[] = [];

    for (const id of targets) {
      const lamp = this.lamps.get(id);
      if (lamp && lamp.isConnected()) {
        promises.push(lamp.disconnect());
      }
    }

    await Promise.all(promises);
  }

  /**
   * Set mood on lamp(s)
   */
  async setMood(target: LampTarget, mood: MoodName): Promise<void> {
    const targets = this.getTargetLamps(target);
    const promises: Promise<MoodName>[] = [];

    for (const id of targets) {
      const lamp = this.lamps.get(id);
      if (lamp && lamp.isReady()) {
        promises.push(lamp.setMood(mood));
      }
    }

    await Promise.all(promises);
  }

  /**
   * Set mood config with single value (e.g., speed, brightness, toggles, presets)
   */
  async setMoodConfigValue(
    target: LampTarget,
    mood: MoodName,
    controlName: string,
    value: number
  ): Promise<void> {
    const control = this.findControl(mood, controlName);
    if (!control) {
      throw new Error(`Unknown control: ${controlName} for mood: ${mood}`);
    }

    if (control.type !== "slider" && control.type !== "toggle" && control.type !== "preset") {
      throw new Error(`Control ${controlName} is not a value-based control`);
    }

    const configId = control.configId;
    if (configId === undefined) {
      throw new Error(`Control ${controlName} does not have a configId`);
    }

    const targets = this.getTargetLamps(target);
    const promises: Promise<void>[] = [];

    for (const id of targets) {
      const lamp = this.lamps.get(id);
      if (lamp && lamp.isReady()) {
        promises.push(lamp.setMoodConfigValue(mood, configId, value));
      }
    }

    await Promise.all(promises);
  }

  /**
   * Set mood config color (hue and saturation)
   */
  async setMoodConfigColor(
    target: LampTarget,
    mood: MoodName,
    controlName: string,
    hue: number,
    saturation: number
  ): Promise<void> {
    const control = this.findControl(mood, controlName);
    if (!control) {
      throw new Error(`Unknown control: ${controlName} for mood: ${mood}`);
    }

    let hueConfigId: number;
    let saturationConfigId: number;

    // Handle both "color" type and "preset" type with hueConfigId/saturationConfigId
    if (control.type === "color") {
      hueConfigId = control.hueConfigId;
      saturationConfigId = control.saturationConfigId;
    } else if (
      control.type === "preset" &&
      control.hueConfigId !== undefined &&
      control.saturationConfigId !== undefined
    ) {
      hueConfigId = control.hueConfigId;
      saturationConfigId = control.saturationConfigId;
    } else {
      throw new Error(`Control ${controlName} is not a color control`);
    }

    const targets = this.getTargetLamps(target);
    const promises: Promise<void>[] = [];

    for (const id of targets) {
      const lamp = this.lamps.get(id);
      if (lamp && lamp.isReady()) {
        promises.push(
          lamp.setMoodConfigValue(mood, hueConfigId, hue),
          lamp.setMoodConfigValue(mood, saturationConfigId, saturation)
        );
      }
    }

    await Promise.all(promises);
  }

  /**
   * Turn lamp(s) on (set to light mood with default brightness)
   */
  async turnOn(target: LampTarget): Promise<void> {
    await this.setMood(target, "light");
  }

  /**
   * Turn lamp(s) off
   */
  async turnOff(target: LampTarget): Promise<void> {
    await this.setMood(target, "off");
  }

  /**
   * Fill all LEDs with a color (raw mode)
   */
  async fillColor(target: LampTarget, color: RGB): Promise<void> {
    const targets = this.getTargetLamps(target);
    const promises: Promise<void>[] = [];

    for (const id of targets) {
      const lamp = this.lamps.get(id);
      if (lamp && lamp.isReady()) {
        promises.push(lamp.setRawFillColor(color));
      }
    }

    await Promise.all(promises);
  }

  /**
   * Check if a lamp is connected
   */
  isConnected(id: LampId): boolean {
    const lamp = this.lamps.get(id);
    return lamp?.isConnected() ?? false;
  }

  /**
   * Check if a lamp is ready
   */
  isReady(id: LampId): boolean {
    const lamp = this.lamps.get(id);
    return lamp?.isReady() ?? false;
  }
}

// Export singleton instance getter
export function getLampManager(): LampManager {
  return LampManager.getInstance();
}

export type { LampManager };
