/**
 * Activity Log - Server-side circular buffer for lamp activity
 *
 * Stores recent activity for debugging and UI display.
 */

export type LogLevel = "info" | "error" | "command" | "response" | "success";

export interface LogEntry {
  id: number;
  timestamp: string;
  level: LogLevel;
  lamp: string;
  message: string;
}

const MAX_ENTRIES = 100;

class ActivityLog {
  private static instance: ActivityLog | null = null;
  private entries: LogEntry[] = [];
  private nextId: number = 1;

  private constructor() {}

  static getInstance(): ActivityLog {
    if (!ActivityLog.instance) {
      ActivityLog.instance = new ActivityLog();
    }
    return ActivityLog.instance;
  }

  private addEntry(level: LogLevel, lamp: string, message: string): void {
    const entry: LogEntry = {
      id: this.nextId++,
      timestamp: new Date().toISOString(),
      level,
      lamp,
      message,
    };

    this.entries.push(entry);

    // Keep only the last MAX_ENTRIES
    if (this.entries.length > MAX_ENTRIES) {
      this.entries = this.entries.slice(-MAX_ENTRIES);
    }

    // Also log to console for server-side debugging
    const prefix = `[${lamp}]`;
    switch (level) {
      case "error":
        console.error(prefix, message);
        break;
      case "command":
        console.log(prefix, "→", message);
        break;
      case "response":
        console.log(prefix, "←", message);
        break;
      case "success":
        console.log(prefix, "✓", message);
        break;
      default:
        console.log(prefix, message);
    }
  }

  info(lamp: string, message: string): void {
    this.addEntry("info", lamp, message);
  }

  error(lamp: string, message: string): void {
    this.addEntry("error", lamp, message);
  }

  command(lamp: string, message: string): void {
    this.addEntry("command", lamp, message);
  }

  response(lamp: string, message: string): void {
    this.addEntry("response", lamp, message);
  }

  success(lamp: string, message: string): void {
    this.addEntry("success", lamp, message);
  }

  /**
   * Get all entries
   */
  getAll(): LogEntry[] {
    return [...this.entries];
  }

  /**
   * Get entries since a specific ID
   */
  getSince(afterId: number): LogEntry[] {
    return this.entries.filter((e) => e.id > afterId);
  }

  /**
   * Clear all entries
   */
  clear(): void {
    this.entries = [];
  }
}

// Export singleton instance
export const activityLog = ActivityLog.getInstance();
