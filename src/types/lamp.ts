/**
 * Types for ION Lamp Controller
 */

import type { MoodName } from "@/lib/ionode";

// Lamp identification - dynamic string IDs
export type LampId = string;
export type LampTarget = LampId | "all";

// Connection status
export type ConnectionStatus =
  | "disconnected"
  | "connecting"
  | "connected"
  | "error";

// Lamp state
export interface LampState {
  id: LampId;
  name: string;
  status: ConnectionStatus;
  currentMood: MoodName;
  error?: string;
}

// Application state
export interface AppState {
  lamps: Record<LampId, LampState>;
  selectedTarget: LampTarget;
  selectedMood: MoodName;
}

// API request/response types
export interface ConnectRequest {
  target: LampTarget;
}

export interface DisconnectRequest {
  target: LampTarget;
}

export interface SetMoodRequest {
  target: LampTarget;
  mood: MoodName;
}

export interface SetMoodConfigRequest {
  target: LampTarget;
  mood: MoodName;
  option: string;
  value?: number;
  hue?: number;
  saturation?: number;
}

export interface LampStatusResponse {
  lamps: Record<LampId, LampState>;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}
