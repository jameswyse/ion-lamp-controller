/**
 * ION Lamp BLE Constants
 * Based on the original ionode library: https://github.com/lavallc/ionode
 */

// BLE Service and Characteristic UUIDs for ION lamp
export const ION_SERVICE_UUID = "2e8b0001c4b743f1bbdd6285294a4116";
export const ION_WRITE_CHAR_UUID = "2e8b0002c4b743f1bbdd6285294a4116";
export const ION_NOTIFY_CHAR_UUID = "2e8b0003c4b743f1bbdd6285294a4116";

// Packet opcodes from ionode protocol
export const OPCODES = {
  ACK: 0x01,
  NAK: 0x02,
  INIT: 0x03,
  SET_DEVICE_NAME: 0x04,
  GET_DEVICE_SETTINGS: 0x05,
  SET_DEVICE_SETTINGS: 0x06,
  SET_WEATHER: 0x07,
  SET_TIME: 0x08,
  SET_MOOD_CONFIG: 0x09,
  GET_MOOD_CONFIG: 0x0a,
  SAVE_MOOD_CONFIGS: 0x0b,
  RESTORE_MOOD_CONFIGS: 0x0c,
  SET_NOTIFICATION_CONFIG: 0x0d,
  GET_NOTIFICATION_CONFIG: 0x0e,
  SET_CURRENT_MOOD: 0x0f,
  GET_CURRENT_MOOD: 0x10,
  TRIGGER_NOTIFICATION: 0x11,
  UPDATE_ROTATION: 0x12,
  GET_ROTATION: 0x13,
  ENTER_DFU_MODE: 0x14,
  SHOW_NOTIFICATION: 0x15,
  SET_RAW_SETTINGS: 0x16,
  BEGIN_BOND: 0x17,
  CLEAR_NOTIFICATION: 0x18,
  SET_RAW_BANK: 0x19,
  SET_RAW_LED: 0x1a,
  SET_RAW_CLEAR_ALL: 0x1b,
  SET_RAW_FILL_COLOR: 0x1c,
  SET_RAW_REFRESH: 0x1d,
} as const;

// NAK (error) codes
export const NAK_CODES = {
  INVALID_OPCODE: 0x01,
  UNKNOWN_DEVICE_TYPE: 0x02,
  INVALID_DEVICE_NAME: 0x03,
  INVALID_DEVICE_SETTINGS: 0x04,
  INVALID_WEATHER: 0x05,
  INVALID_TIME: 0x06,
  INVALID_MOOD_CONFIG: 0x07,
  UNKNOWN_MOOD: 0x08,
  UNKNOWN_MOOD_CONFIG: 0x09,
  INVALID_NOTIFICATION_CONFIG: 0x0a,
  UNKNOWN_NOTIFICATION: 0x0b,
  INVALID_ROTATION: 0x0c,
  BOND_FAILED: 0x0d,
  NO_BOND: 0x0e,
  NO_INIT: 0x0f,
} as const;

// Device types for INIT packet
export const DEVICE_TYPES = {
  IOS: 0x01,
  ANDROID: 0x02,
  IONODE: 0x03,
} as const;

// Mood IDs - based on ION firmware (note: 5 and 9 are not used)
export const MOOD_IDS = {
  off: 1,
  light: 2,
  digitalrain: 3,
  flame: 4,
  // 5 is unused
  rainbow: 6,
  weather: 7,
  thermometer: 8,
  // 9 is unused
  hourglass: 10,
  lava: 11,
  lines: 12,
  plasma: 13,
  sparkle: 14,
  spiral: 15,
  fireworks: 16,
  strobe: 17,
  pulse: 18,
  rave: 19,
} as const;

export type MoodName = keyof typeof MOOD_IDS;

export const MOOD_NAMES: MoodName[] = Object.keys(MOOD_IDS) as MoodName[];

// Reverse lookup: ID to name
export const MOOD_BY_ID: Record<number, MoodName> = Object.fromEntries(
  Object.entries(MOOD_IDS).map(([name, id]) => [id, name as MoodName])
);

// Light presets
export const LIGHT_PRESETS = {
  candle: 1,
  incandescent: 2,
  fluorescent: 3,
  bluesky: 4,
  sunlight: 5,
} as const;

export type LightPreset = keyof typeof LIGHT_PRESETS;

// Notification patterns
export const NOTIFICATION_PATTERNS = {
  halo: 0,
  spin: 1,
  glow: 2,
} as const;

export type NotificationType = keyof typeof NOTIFICATION_PATTERNS;

// Number of LEDs on ION
export const LED_COUNT = 40;
export const SIDES = 4;
export const LEDS_PER_SIDE = 10;
