/**
 * BLE Manager - Singleton for coordinating noble BLE scanning
 *
 * This module manages the shared noble instance and coordinates
 * scanning for multiple ION lamps without event listener conflicts.
 */

import type { Peripheral } from "@abandonware/noble";
import { activityLog } from "./activity-log";

interface PendingConnection {
  name: string;
  resolve: (peripheral: Peripheral) => void;
  reject: (error: Error) => void;
  timeout: NodeJS.Timeout;
}

class BleManager {
  private static instance: BleManager | null = null;
  private noble: typeof import("@abandonware/noble") | null = null;
  private initialized: boolean = false;
  private scanning: boolean = false;
  private pendingConnections: Map<string, PendingConnection> = new Map();
  private discoveredPeripherals: Map<string, Peripheral> = new Map();
  private stateChangeHandler: ((state: string) => void) | null = null;
  private discoverHandler: ((peripheral: Peripheral) => void) | null = null;

  private constructor() {}

  static getInstance(): BleManager {
    if (!BleManager.instance) {
      BleManager.instance = new BleManager();
    }
    return BleManager.instance;
  }

  /**
   * Initialize noble and set up event handlers
   */
  private async initialize(): Promise<void> {
    if (this.initialized) return;

    activityLog.info("BLE", "Initializing Bluetooth...");

    const nobleModule = await import("@abandonware/noble");
    this.noble =
      (nobleModule as { default?: typeof import("@abandonware/noble") })
        .default || nobleModule;

    // Set up single event handlers
    this.stateChangeHandler = (state: string) => {
      activityLog.info("BLE", `Bluetooth state: ${state}`);
      if (state === "poweredOn") {
        this.startScanningIfNeeded();
      } else if (state === "poweredOff") {
        this.scanning = false;
        // Reject all pending connections
        for (const [name, pending] of this.pendingConnections) {
          clearTimeout(pending.timeout);
          pending.reject(new Error("Bluetooth is powered off"));
          this.pendingConnections.delete(name);
        }
      }
    };

    this.discoverHandler = (peripheral: Peripheral) => {
      const localName = peripheral.advertisement?.localName;
      if (!localName) return;

      // Check if this is a lamp we're looking for
      const pending = this.pendingConnections.get(localName);
      if (pending) {
        activityLog.info(localName, "Found device, connecting...");
        clearTimeout(pending.timeout);
        this.pendingConnections.delete(localName);
        this.discoveredPeripherals.set(localName, peripheral);
        pending.resolve(peripheral);

        // Stop scanning if no more pending connections
        if (this.pendingConnections.size === 0) {
          this.stopScanning();
        }
      }
    };

    this.noble.on("stateChange", this.stateChangeHandler);
    this.noble.on("discover", this.discoverHandler);

    this.initialized = true;
    activityLog.info("BLE", "Bluetooth initialized");
  }

  /**
   * Start scanning if there are pending connections and not already scanning
   */
  private startScanningIfNeeded(): void {
    if (!this.noble || this.scanning || this.pendingConnections.size === 0) {
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const currentState = (this.noble as any)._state;
    if (currentState !== "poweredOn") {
      return;
    }

    activityLog.info("BLE", "Starting scan...");
    this.scanning = true;
    this.noble.startScanning([], true); // allowDuplicates=true for reliability
  }

  /**
   * Stop scanning
   */
  private stopScanning(): void {
    if (!this.noble || !this.scanning) return;

    activityLog.info("BLE", "Stopping scan");
    this.noble.stopScanning();
    this.scanning = false;
  }

  /**
   * Scan for a lamp by name and return the peripheral when found
   */
  async scanForLamp(name: string, timeoutMs: number = 30000): Promise<Peripheral> {
    await this.initialize();

    // Check if already discovered
    const existing = this.discoveredPeripherals.get(name);
    if (existing) {
      activityLog.info(name, "Using cached peripheral");
      return existing;
    }

    // Check if already pending
    if (this.pendingConnections.has(name)) {
      activityLog.info(name, "Already scanning for this device");
      return new Promise((resolve, reject) => {
        const existing = this.pendingConnections.get(name)!;
        const originalResolve = existing.resolve;
        const originalReject = existing.reject;
        existing.resolve = (peripheral) => {
          originalResolve(peripheral);
          resolve(peripheral);
        };
        existing.reject = (error) => {
          originalReject(error);
          reject(error);
        };
      });
    }

    activityLog.info(name, "Scanning for device...");

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.pendingConnections.delete(name);
        activityLog.error(name, "Scan timeout - device not found");
        reject(new Error(`Timeout scanning for ${name}`));

        if (this.pendingConnections.size === 0) {
          this.stopScanning();
        }
      }, timeoutMs);

      this.pendingConnections.set(name, {
        name,
        resolve,
        reject,
        timeout,
      });

      this.startScanningIfNeeded();
    });
  }

  /**
   * Remove a peripheral from the cache (e.g., on disconnect)
   */
  clearPeripheral(name: string): void {
    this.discoveredPeripherals.delete(name);
  }

  /**
   * Check if Bluetooth is available and powered on
   */
  async isBluetoothReady(): Promise<boolean> {
    await this.initialize();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (this.noble as any)?._state === "poweredOn";
  }
}

// Export singleton getter
export function getBleManager(): BleManager {
  return BleManager.getInstance();
}

export type { BleManager };
