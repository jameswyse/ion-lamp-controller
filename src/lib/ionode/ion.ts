/**
 * ION Lamp Controller
 * TypeScript implementation based on ionode library: https://github.com/lavallc/ionode
 *
 * Controls an ION Bluetooth LED lamp via BLE using the Lumen protocol.
 */

import { EventEmitter } from "events";
import type { Peripheral, Characteristic } from "@abandonware/noble";
import {
  ION_WRITE_CHAR_UUID,
  ION_NOTIFY_CHAR_UUID,
  OPCODES,
  NAK_CODES,
  DEVICE_TYPES,
  MOOD_IDS,
  MOOD_BY_ID,
  type MoodName,
  type NotificationType,
  NOTIFICATION_PATTERNS,
  LED_COUNT,
} from "./constants";
import { getBleManager } from "../ble-manager";
import { activityLog } from "../activity-log";

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface IonEvents {
  discovered: () => void;
  connected: () => void;
  disconnected: () => void;
  reconnecting: () => void;
  error: (error: Error) => void;
  mood_changed: (moodName: MoodName) => void;
  ready: () => void;
}

export class Ion extends EventEmitter {
  private name: string;
  private peripheral: Peripheral | null = null;
  private writeCharacteristic: Characteristic | null = null;
  private notifyCharacteristic: Characteristic | null = null;
  private _isConnected: boolean = false;
  private _isReady: boolean = false;
  private _isInitialized: boolean = false;
  private autoReconnect: boolean = false;
  private currentMood: MoodName = "off";
  private rawBuffer: RGB[] = [];
  private nextRequestId: number = 0;
  private pendingCallbacks: Map<
    number,
    (err: Error | null, data?: Buffer) => void
  > = new Map();
  private disconnectHandler: (() => void) | null = null;
  private dataHandler: ((data: Buffer) => void) | null = null;

  constructor(name: string) {
    super();
    this.name = name;
    this.initRawBuffer();
  }

  private initRawBuffer(): void {
    this.rawBuffer = Array(LED_COUNT)
      .fill(null)
      .map(() => ({ r: 0, g: 0, b: 0 }));
  }

  private getNextRequestId(): number {
    const id = this.nextRequestId;
    this.nextRequestId = (this.nextRequestId + 1) % 256;
    return id;
  }

  /**
   * Connect to the ION lamp
   */
  async connect(): Promise<void> {
    activityLog.info(this.name, "Connecting...");

    try {
      const bleManager = getBleManager();
      const peripheral = await bleManager.scanForLamp(this.name);

      this.peripheral = peripheral;
      this.emit("discovered");

      await this.connectToPeripheral();
    } catch (err) {
      const error =
        err instanceof Error ? err : new Error(String(err) || "Connection failed");
      activityLog.error(this.name, `Connection failed: ${error.message}`);
      this.emit("error", error);
      throw error;
    }
  }

  private async connectToPeripheral(): Promise<void> {
    if (!this.peripheral) return;

    return new Promise((resolve, reject) => {
      activityLog.info(this.name, "Connecting to peripheral...");

      this.peripheral!.connect((err) => {
        if (err) {
          const errorMsg = typeof err === "string" ? err : (err as Error).message || String(err);
          activityLog.error(this.name, `Peripheral connect error: ${errorMsg}`);
          reject(new Error(errorMsg));
          return;
        }

        this._isConnected = true;
        activityLog.success(this.name, "Connected to peripheral");
        this.emit("connected");

        // Set up disconnect handler
        this.disconnectHandler = () => {
          activityLog.info(this.name, "Disconnected");
          this._isConnected = false;
          this._isReady = false;
          this._isInitialized = false;
          this.cleanup();
          this.emit("disconnected");

          // Clear from BLE manager cache
          getBleManager().clearPeripheral(this.name);

          if (this.autoReconnect) {
            activityLog.info(this.name, "Reconnecting in 2 seconds...");
            this.emit("reconnecting");
            setTimeout(() => this.connect(), 2000);
          }
        };
        this.peripheral!.once("disconnect", this.disconnectHandler);

        this.discoverCharacteristics()
          .then(() => this.initializeProtocol())
          .then(() => {
            this._isReady = true;
            activityLog.success(this.name, "Ready!");
            this.emit("ready");
            resolve();
          })
          .catch((discoverErr) => {
            activityLog.error(this.name, `Setup failed: ${discoverErr.message}`);
            reject(discoverErr);
          });
      });
    });
  }

  private async discoverCharacteristics(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.peripheral) {
        reject(new Error("No peripheral connected"));
        return;
      }

      activityLog.info(this.name, "Discovering characteristics...");

      this.peripheral.discoverAllServicesAndCharacteristics(
        (err, services, characteristics) => {
          if (err) {
            reject(err);
            return;
          }

          // Find our characteristics
          for (const char of characteristics || []) {
            const uuid = char.uuid.toLowerCase();
            if (uuid === ION_WRITE_CHAR_UUID.toLowerCase()) {
              this.writeCharacteristic = char;
            } else if (uuid === ION_NOTIFY_CHAR_UUID.toLowerCase()) {
              this.notifyCharacteristic = char;
            }
          }

          if (!this.writeCharacteristic || !this.notifyCharacteristic) {
            reject(new Error("ION characteristics not found"));
            return;
          }

          activityLog.info(this.name, "Found ION characteristics");

          // Subscribe to notifications
          this.notifyCharacteristic.subscribe((subErr) => {
            if (subErr) {
              reject(subErr);
              return;
            }

            // Handle incoming notifications
            this.dataHandler = (data: Buffer) => {
              this.handleNotification(data);
            };
            this.notifyCharacteristic!.on("data", this.dataHandler);

            activityLog.info(this.name, "Subscribed to notifications");
            resolve();
          });
        }
      );
    });
  }

  private handleNotification(data: Buffer): void {
    if (data.length < 2) return;

    const requestId = data[0];
    const opcode = data[1];
    const hexData = data.toString("hex");

    // Check for pending callback
    const callback = this.pendingCallbacks.get(requestId);

    if (opcode === OPCODES.ACK) {
      activityLog.response(this.name, `ACK (reqId=${requestId})`);
      if (callback) {
        this.pendingCallbacks.delete(requestId);
        callback(null, data);
      }
    } else if (opcode === OPCODES.NAK) {
      const nakCode = data[2];
      const nakName =
        Object.entries(NAK_CODES).find(([, v]) => v === nakCode)?.[0] ||
        `Unknown(${nakCode})`;
      activityLog.error(this.name, `NAK: ${nakName} (reqId=${requestId})`);

      const error = new Error(`Command rejected: ${nakName}`);
      if (callback) {
        this.pendingCallbacks.delete(requestId);
        callback(error);
      }
    } else if (opcode === OPCODES.INIT) {
      if (data.length >= 5) {
        const protocolVersion = data.readUInt16LE(2);
        const firmwareVersion = data.readUInt16LE(4);
        activityLog.response(
          this.name,
          `INIT response: protocol v${protocolVersion}, firmware v${firmwareVersion}`
        );
      }
      if (callback) {
        this.pendingCallbacks.delete(requestId);
        callback(null, data);
      }
    } else if (requestId === 0xff) {
      // Unsolicited event (e.g., mood changed via tap)
      if (opcode === OPCODES.SET_CURRENT_MOOD && data.length >= 3) {
        const moodId = data[2];
        const moodName = MOOD_BY_ID[moodId];
        if (moodName) {
          this.currentMood = moodName;
          activityLog.info(this.name, `Mood changed externally: ${moodName}`);
          this.emit("mood_changed", moodName);
        }
      } else {
        activityLog.info(this.name, `Unsolicited event: ${hexData}`);
      }
    } else if (callback) {
      activityLog.response(this.name, `Response: ${hexData}`);
      this.pendingCallbacks.delete(requestId);
      callback(null, data);
    }
  }

  private async initializeProtocol(): Promise<void> {
    return new Promise((resolve, reject) => {
      const reqId = this.getNextRequestId();
      const initPacket = Buffer.from([reqId, OPCODES.INIT, DEVICE_TYPES.IONODE]);

      activityLog.command(this.name, `INIT (reqId=${reqId})`);

      const timeout = setTimeout(() => {
        this.pendingCallbacks.delete(reqId);
        reject(new Error("INIT timeout"));
      }, 5000);

      this.pendingCallbacks.set(reqId, (err, data) => {
        clearTimeout(timeout);
        if (err) {
          reject(err);
          return;
        }

        if (data && data.length >= 5) {
          const protocolVersion = data.readUInt16LE(2);
          const firmwareVersion = data.readUInt16LE(4);
          activityLog.success(
            this.name,
            `Initialized - protocol v${protocolVersion}, firmware v${firmwareVersion}`
          );
        }

        this._isInitialized = true;
        resolve();
      });

      this.writeCharacteristic!.write(initPacket, false, (err) => {
        if (err) {
          clearTimeout(timeout);
          this.pendingCallbacks.delete(reqId);
          reject(err);
        }
      });
    });
  }

  private async sendCommand(
    opcode: number,
    data: number[] = []
  ): Promise<Buffer | undefined> {
    if (!this._isInitialized) {
      throw new Error("Not initialized");
    }

    return new Promise((resolve, reject) => {
      const reqId = this.getNextRequestId();
      const packet = Buffer.from([reqId, opcode, ...data]);

      const opcodeName =
        Object.entries(OPCODES).find(([, v]) => v === opcode)?.[0] || `0x${opcode.toString(16)}`;
      activityLog.command(this.name, `${opcodeName} (reqId=${reqId}, data=[${data.join(",")}])`);

      const timeout = setTimeout(() => {
        this.pendingCallbacks.delete(reqId);
        activityLog.error(this.name, `Command timeout: ${opcodeName}`);
        reject(new Error("Command timeout"));
      }, 5000);

      this.pendingCallbacks.set(reqId, (err, responseData) => {
        clearTimeout(timeout);
        if (err) {
          reject(err);
        } else {
          resolve(responseData);
        }
      });

      this.writeCharacteristic!.write(packet, false, (err) => {
        if (err) {
          clearTimeout(timeout);
          this.pendingCallbacks.delete(reqId);
          const errorMsg = typeof err === "string" ? err : String(err);
          activityLog.error(this.name, `Write error: ${errorMsg}`);
          reject(new Error(errorMsg));
        }
      });
    });
  }

  /**
   * Clean up event handlers
   */
  private cleanup(): void {
    if (this.notifyCharacteristic && this.dataHandler) {
      this.notifyCharacteristic.removeListener("data", this.dataHandler);
      this.dataHandler = null;
    }
    if (this.peripheral && this.disconnectHandler) {
      this.peripheral.removeListener("disconnect", this.disconnectHandler);
      this.disconnectHandler = null;
    }
    this.writeCharacteristic = null;
    this.notifyCharacteristic = null;
    this.pendingCallbacks.clear();
  }

  /**
   * Disconnect from the ION lamp
   */
  async disconnect(): Promise<void> {
    activityLog.info(this.name, "Disconnecting...");
    this.autoReconnect = false;

    if (this.peripheral && this._isConnected) {
      return new Promise((resolve) => {
        this.peripheral!.disconnect(() => {
          this._isConnected = false;
          this._isReady = false;
          this._isInitialized = false;
          this.cleanup();
          getBleManager().clearPeripheral(this.name);
          activityLog.info(this.name, "Disconnected");
          resolve();
        });
      });
    }
  }

  getName(): string {
    return this.name;
  }

  isConnected(): boolean {
    return this._isConnected;
  }

  isReady(): boolean {
    return this._isReady;
  }

  setAutoReconnect(enabled: boolean): void {
    this.autoReconnect = enabled;
  }

  /**
   * Set the current mood
   */
  async setMood(moodName: MoodName): Promise<MoodName> {
    const moodId = MOOD_IDS[moodName];
    if (moodId === undefined) {
      throw new Error(`Unknown mood: ${moodName}`);
    }

    activityLog.command(this.name, `Set mood: ${moodName} (id=${moodId})`);
    await this.sendCommand(OPCODES.SET_CURRENT_MOOD, [moodId]);
    this.currentMood = moodName;
    activityLog.success(this.name, `Mood set to ${moodName}`);
    this.emit("mood_changed", moodName);
    return moodName;
  }

  getCurrentMood(): MoodName {
    return this.currentMood;
  }

  /**
   * Set a mood config option with a single value
   */
  async setMoodConfigValue(
    moodName: MoodName,
    configId: number,
    value: number
  ): Promise<void> {
    const moodId = MOOD_IDS[moodName];
    if (moodId === undefined) {
      throw new Error(`Unknown mood: ${moodName}`);
    }

    // Config packet: [moodId, configId, value (4 bytes LE)]
    const valueBytes = [
      value & 0xff,
      (value >> 8) & 0xff,
      (value >> 16) & 0xff,
      (value >> 24) & 0xff,
    ];
    await this.sendCommand(OPCODES.SET_MOOD_CONFIG, [moodId, configId, ...valueBytes]);
  }

  /**
   * Save the current mood's configs to flash memory
   */
  async saveMoodConfigs(): Promise<void> {
    await this.sendCommand(OPCODES.SAVE_MOOD_CONFIGS);
  }

  /**
   * Restore the current mood's configs to factory default
   */
  async restoreMoodConfigs(): Promise<void> {
    await this.sendCommand(OPCODES.RESTORE_MOOD_CONFIGS);
  }

  /**
   * Show a notification on the ION
   */
  async showNotification(
    notificationType: NotificationType,
    hue: number,
    brightness: number,
    saturation: number,
    speed: number,
    duration: number,
    sticky: boolean
  ): Promise<void> {
    const patternId = NOTIFICATION_PATTERNS[notificationType];
    if (patternId === undefined) {
      throw new Error(`Unknown notification type: ${notificationType}`);
    }

    const hueHigh = (hue >> 8) & 0xff;
    const hueLow = hue & 0xff;

    await this.sendCommand(OPCODES.SHOW_NOTIFICATION, [
      patternId,
      hueHigh,
      hueLow,
      brightness & 0xff,
      saturation & 0xff,
      speed & 0xff,
      duration & 0xff,
      sticky ? 1 : 0,
    ]);
  }

  /**
   * Clear a sticky notification
   */
  async clearNotification(): Promise<void> {
    await this.sendCommand(OPCODES.CLEAR_NOTIFICATION);
  }

  // ============ Raw Mode Methods ============

  setRawLED(ledIndex: number, color: RGB): void {
    if (ledIndex < 0 || ledIndex >= LED_COUNT) {
      throw new Error(`LED index out of range: ${ledIndex}`);
    }
    this.rawBuffer[ledIndex] = { ...color };
  }

  async setRawShow(): Promise<void> {
    // Send raw buffer in banks of 5 LEDs each
    for (let bank = 0; bank < 8; bank++) {
      const startIdx = bank * 5;
      const leds: number[] = [];
      for (let i = 0; i < 5; i++) {
        const led = this.rawBuffer[startIdx + i];
        leds.push(led.r, led.g, led.b);
      }
      await this.sendCommand(OPCODES.SET_RAW_BANK, [bank, ...leds]);
    }
    await this.sendCommand(OPCODES.SET_RAW_REFRESH);
  }

  async setRawClearAll(): Promise<void> {
    this.initRawBuffer();
    await this.sendCommand(OPCODES.SET_RAW_CLEAR_ALL);
  }

  async setRawFillColor(color: RGB): Promise<void> {
    for (let i = 0; i < LED_COUNT; i++) {
      this.rawBuffer[i] = { ...color };
    }
    await this.sendCommand(OPCODES.SET_RAW_FILL_COLOR, [color.r, color.g, color.b]);
  }
}

/**
 * Create a new ION lamp controller
 */
export function createLamp(name: string): Ion {
  return new Ion(name);
}
