/**
 * Mood Configuration Metadata
 *
 * Defines the controls available for each mood in the UI
 */

import type { MoodName } from "./ionode";

// Control types
export type ControlType = "slider" | "color" | "toggle" | "preset";

export interface SliderControl {
  type: "slider";
  name: string;
  label: string;
  configId: number;
  min: number;
  max: number;
  defaultValue?: number;
}

export interface ColorControl {
  type: "color";
  name: string;
  label: string;
  hueConfigId: number;
  saturationConfigId: number;
}

export interface ToggleControl {
  type: "toggle";
  name: string;
  label: string;
  configId: number;
  defaultValue?: boolean;
}

// Unified preset option - can be firmware preset, color temp preset, or custom
export interface PresetOption {
  id: string;
  label: string;
  cssColor?: string; // For color preview swatch
  // For firmware presets
  configValue?: number;
  // For color temperature presets (fixed hue/saturation)
  hue?: number;
  saturation?: number;
  // For custom color option (shows sliders when selected)
  isCustom?: boolean;
}

export interface PresetControl {
  type: "preset";
  name: string;
  label: string;
  configId?: number; // For firmware presets
  hueConfigId?: number; // For color presets
  saturationConfigId?: number; // For color presets
  options: PresetOption[];
}

export type MoodControl =
  | SliderControl
  | ColorControl
  | ToggleControl
  | PresetControl;

export interface MoodConfig {
  name: MoodName;
  label: string;
  icon: string;
  description: string;
  controls: MoodControl[];
}

// Mood configurations with their controls
// Config IDs are based on the ionode ion.json file
export const MOOD_CONFIGS: MoodConfig[] = [
  {
    name: "off",
    label: "Off",
    icon: "⭘",
    description: "Turn off the lamp",
    controls: [],
  },
  {
    name: "light",
    label: "Light",
    icon: "💡",
    description: "Solid ambient light with presets",
    controls: [
      {
        type: "preset",
        name: "preset",
        label: "Light Preset",
        configId: 1,
        hueConfigId: 3,
        saturationConfigId: 4,
        options: [
          // Firmware presets
          { id: "candle", label: "Candle", configValue: 1, cssColor: "#ff9933" },
          { id: "incandescent", label: "Incandescent", configValue: 2, cssColor: "#ffcc66" },
          { id: "fluorescent", label: "Fluorescent", configValue: 3, cssColor: "#ffffff" },
          { id: "bluesky", label: "Blue Sky", configValue: 4, cssColor: "#87ceeb" },
          { id: "sunlight", label: "Sunlight", configValue: 5, cssColor: "#fffacd" },
          // Custom color temperature presets
          { id: "warm2700k", label: "Warm 2700K", hue: 30, saturation: 200, cssColor: "#ffb366" },
          { id: "soft3000k", label: "Soft 3000K", hue: 35, saturation: 180, cssColor: "#ffc080" },
          { id: "neutral4000k", label: "Neutral 4000K", hue: 45, saturation: 120, cssColor: "#ffd9a6" },
          { id: "cool5000k", label: "Cool 5000K", hue: 55, saturation: 80, cssColor: "#ffe6c0" },
          { id: "daylight6500k", label: "Daylight 6500K", hue: 200, saturation: 40, cssColor: "#e6f0ff" },
          // Custom option - shows color sliders when selected
          { id: "custom", label: "Custom", isCustom: true, cssColor: "conic-gradient(red, yellow, lime, aqua, blue, magenta, red)" },
        ],
      },
      {
        type: "slider",
        name: "brightness",
        label: "Brightness",
        configId: 2,
        min: 0,
        max: 255,
        defaultValue: 200,
      },
      {
        type: "toggle",
        name: "lowglow",
        label: "Low Glow Mode",
        configId: 5,
        defaultValue: false,
      },
    ],
  },
  {
    name: "flame",
    label: "Flame",
    icon: "🔥",
    description: "Flickering fire effect",
    controls: [
      {
        type: "color",
        name: "color",
        label: "Flame Color",
        hueConfigId: 1,
        saturationConfigId: 2,
      },
      {
        type: "toggle",
        name: "inferno",
        label: "Inferno Mode",
        configId: 3,
        defaultValue: false,
      },
      {
        type: "toggle",
        name: "enablesound",
        label: "Sound Reactive",
        configId: 4,
        defaultValue: false,
      },
    ],
  },
  {
    name: "digitalrain",
    label: "Digital Rain",
    icon: "🌧️",
    description: "Matrix-style falling code",
    controls: [
      {
        type: "color",
        name: "color",
        label: "Color",
        hueConfigId: 1,
        saturationConfigId: 2,
      },
      {
        type: "slider",
        name: "speed",
        label: "Speed",
        configId: 3,
        min: 0,
        max: 255,
        defaultValue: 128,
      },
    ],
  },
  {
    name: "rainbow",
    label: "Rainbow",
    icon: "🌈",
    description: "Smooth rainbow cycling",
    controls: [
      {
        type: "slider",
        name: "speed",
        label: "Speed",
        configId: 1,
        min: 0,
        max: 150,
        defaultValue: 75,
      },
      {
        type: "slider",
        name: "brightness",
        label: "Brightness",
        configId: 2,
        min: 0,
        max: 255,
        defaultValue: 200,
      },
      {
        type: "toggle",
        name: "reverse",
        label: "Reverse Direction",
        configId: 3,
        defaultValue: false,
      },
    ],
  },
  {
    name: "weather",
    label: "Weather",
    icon: "🌤️",
    description: "Display current weather conditions",
    controls: [
      {
        type: "toggle",
        name: "forecast",
        label: "Show Forecast",
        configId: 1,
        defaultValue: false,
      },
    ],
  },
  {
    name: "thermometer",
    label: "Thermometer",
    icon: "🌡️",
    description: "Display temperature visually",
    controls: [
      {
        type: "toggle",
        name: "forecast",
        label: "Show Forecast",
        configId: 1,
        defaultValue: false,
      },
    ],
  },
  {
    name: "hourglass",
    label: "Hourglass",
    icon: "⏳",
    description: "Visual countdown timer",
    controls: [
      {
        type: "slider",
        name: "time",
        label: "Time (seconds)",
        configId: 1,
        min: 0,
        max: 3600,
        defaultValue: 300,
      },
      {
        type: "color",
        name: "color",
        label: "Color",
        hueConfigId: 2,
        saturationConfigId: 3,
      },
    ],
  },
  {
    name: "lava",
    label: "Lava",
    icon: "🌋",
    description: "Flowing lava lamp effect",
    controls: [
      {
        type: "slider",
        name: "speed",
        label: "Speed",
        configId: 1,
        min: 0,
        max: 255,
        defaultValue: 128,
      },
      {
        type: "color",
        name: "color",
        label: "Color",
        hueConfigId: 2,
        saturationConfigId: 3,
      },
    ],
  },
  {
    name: "lines",
    label: "Lines",
    icon: "📊",
    description: "Moving line patterns",
    controls: [
      {
        type: "color",
        name: "color",
        label: "Color",
        hueConfigId: 1,
        saturationConfigId: 2,
      },
      {
        type: "slider",
        name: "speed",
        label: "Speed",
        configId: 3,
        min: 0,
        max: 255,
        defaultValue: 128,
      },
    ],
  },
  {
    name: "plasma",
    label: "Plasma",
    icon: "🔮",
    description: "Psychedelic plasma waves",
    controls: [
      {
        type: "color",
        name: "color",
        label: "Color",
        hueConfigId: 1,
        saturationConfigId: 2,
      },
      {
        type: "slider",
        name: "speed",
        label: "Speed",
        configId: 3,
        min: 0,
        max: 150,
        defaultValue: 75,
      },
      {
        type: "toggle",
        name: "soundenabled",
        label: "Sound Reactive",
        configId: 4,
        defaultValue: false,
      },
    ],
  },
  {
    name: "sparkle",
    label: "Sparkle",
    icon: "✨",
    description: "Twinkling sparkle effect",
    controls: [
      {
        type: "color",
        name: "color",
        label: "Color",
        hueConfigId: 1,
        saturationConfigId: 2,
      },
      {
        type: "slider",
        name: "speed",
        label: "Speed",
        configId: 3,
        min: 0,
        max: 150,
        defaultValue: 75,
      },
      {
        type: "slider",
        name: "sparklebrightness",
        label: "Sparkle Brightness",
        configId: 4,
        min: 0,
        max: 255,
        defaultValue: 200,
      },
    ],
  },
  {
    name: "spiral",
    label: "Spiral",
    icon: "🌀",
    description: "Rotating spiral pattern",
    controls: [
      {
        type: "color",
        name: "color",
        label: "Color",
        hueConfigId: 1,
        saturationConfigId: 2,
      },
      {
        type: "slider",
        name: "speed",
        label: "Speed",
        configId: 3,
        min: 0,
        max: 255,
        defaultValue: 128,
      },
      {
        type: "slider",
        name: "brightness",
        label: "Brightness",
        configId: 4,
        min: 0,
        max: 255,
        defaultValue: 200,
      },
    ],
  },
  {
    name: "fireworks",
    label: "Fireworks",
    icon: "🎆",
    description: "Explosive firework bursts",
    controls: [
      {
        type: "color",
        name: "dominantcolor",
        label: "Dominant Color",
        hueConfigId: 1,
        saturationConfigId: 2,
      },
      {
        type: "toggle",
        name: "enablecolor",
        label: "Enable Color",
        configId: 3,
        defaultValue: true,
      },
      {
        type: "slider",
        name: "speed",
        label: "Speed",
        configId: 4,
        min: 0,
        max: 255,
        defaultValue: 128,
      },
      {
        type: "slider",
        name: "frequency",
        label: "Frequency",
        configId: 5,
        min: 0,
        max: 255,
        defaultValue: 128,
      },
      {
        type: "toggle",
        name: "soundenabled",
        label: "Sound Reactive",
        configId: 6,
        defaultValue: false,
      },
    ],
  },
  {
    name: "strobe",
    label: "Strobe",
    icon: "⚡",
    description: "Flashing strobe light",
    controls: [
      {
        type: "color",
        name: "color",
        label: "Color",
        hueConfigId: 1,
        saturationConfigId: 2,
      },
      {
        type: "toggle",
        name: "colorenabled",
        label: "Enable Color",
        configId: 3,
        defaultValue: true,
      },
      {
        type: "slider",
        name: "interval",
        label: "Interval",
        configId: 4,
        min: 0,
        max: 255,
        defaultValue: 128,
      },
    ],
  },
  {
    name: "pulse",
    label: "Pulse",
    icon: "💓",
    description: "Pulsing brightness effect",
    controls: [
      {
        type: "slider",
        name: "speed",
        label: "Speed",
        configId: 1,
        min: 0,
        max: 255,
        defaultValue: 128,
      },
      {
        type: "toggle",
        name: "soundenabled",
        label: "Sound Reactive",
        configId: 2,
        defaultValue: false,
      },
    ],
  },
  {
    name: "rave",
    label: "Rave",
    icon: "🎵",
    description: "Party mode with bass reactive colors",
    controls: [
      {
        type: "slider",
        name: "speed",
        label: "Speed",
        configId: 1,
        min: 0,
        max: 255,
        defaultValue: 128,
      },
      {
        type: "color",
        name: "dominantcolor",
        label: "Dominant Color",
        hueConfigId: 2,
        saturationConfigId: 3,
      },
      {
        type: "toggle",
        name: "bassboost",
        label: "Bass Boost",
        configId: 4,
        defaultValue: false,
      },
    ],
  },
];

// Helper to get mood config by name
export function getMoodConfig(name: MoodName): MoodConfig | undefined {
  return MOOD_CONFIGS.find((config) => config.name === name);
}

// Get all mood names
export function getAllMoodNames(): MoodName[] {
  return MOOD_CONFIGS.map((config) => config.name);
}
