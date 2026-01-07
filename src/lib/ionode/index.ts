/**
 * IONode - TypeScript BLE Controller for ION LED Lamps
 *
 * Based on: https://github.com/lavallc/ionode
 * Modernized with TypeScript and @abandonware/noble
 */

export { Ion, createLamp, type RGB, type IonEvents } from "./ion";
export {
  MOOD_IDS,
  MOOD_NAMES,
  MOOD_BY_ID,
  LIGHT_PRESETS,
  NOTIFICATION_PATTERNS,
  OPCODES,
  NAK_CODES,
  LED_COUNT,
  SIDES,
  LEDS_PER_SIDE,
  type MoodName,
  type LightPreset,
  type NotificationType,
} from "./constants";
