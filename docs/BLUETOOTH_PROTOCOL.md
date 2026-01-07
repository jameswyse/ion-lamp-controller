# ION Lamp Bluetooth Protocol Documentation

This document describes the Bluetooth Low Energy (BLE) protocol used to communicate with LAVA ION lamps. The protocol is based on reverse engineering of the official mobile app and the [ionode](https://github.com/lavallc/ionode) library.

## Overview

The ION lamp uses Bluetooth Low Energy (BLE) with a custom protocol called the "Lumen protocol". Communication is bidirectional:
- **Write**: Send commands to the lamp
- **Notify**: Receive responses and events from the lamp

## BLE Service and Characteristics

### Service UUID
```
2e8b0001c4b743f1bbdd6285294a4116
```

### Characteristics

#### Write Characteristic (Command)
- **UUID**: `2e8b0002c4b743f1bbdd6285294a4116`
- **Properties**: Write (without response)
- **Usage**: Send commands to the lamp

#### Notify Characteristic (Response/Events)
- **UUID**: `2e8b0003c4b743f1bbdd6285294a4116`
- **Properties**: Notify
- **Usage**: Receive responses and unsolicited events

## Packet Format

All packets follow this structure:

```
[Request ID] [Opcode] [Data...]
```

- **Request ID** (1 byte): Unique identifier for request/response matching (0x00-0xFF)
- **Opcode** (1 byte): Command type (see Opcodes section)
- **Data** (variable): Command-specific data

### Request ID

- Range: 0x00-0xFF (wraps around)
- Used to match responses to requests
- Special value `0xFF` indicates unsolicited events (mood changes via tap, etc.)

## Opcodes

### Control Opcodes

| Opcode | Name | Description |
|--------|------|-------------|
| 0x01 | ACK | Acknowledgment (success) |
| 0x02 | NAK | Negative acknowledgment (error) |
| 0x03 | INIT | Initialize connection |

### Mood Opcodes

| Opcode | Name | Description |
|--------|------|-------------|
| 0x0f | SET_CURRENT_MOOD | Set active mood |
| 0x10 | GET_CURRENT_MOOD | Get current mood |
| 0x09 | SET_MOOD_CONFIG | Set mood configuration value |
| 0x0a | GET_MOOD_CONFIG | Get mood configuration value |
| 0x0b | SAVE_MOOD_CONFIGS | Save current mood configs to flash |
| 0x0c | RESTORE_MOOD_CONFIGS | Restore mood configs to defaults |

### Notification Opcodes

| Opcode | Name | Description |
|--------|------|-------------|
| 0x15 | SHOW_NOTIFICATION | Show notification pattern |
| 0x18 | CLEAR_NOTIFICATION | Clear notification |

### Raw Mode Opcodes

| Opcode | Name | Description |
|--------|------|-------------|
| 0x19 | SET_RAW_BANK | Set LED bank (5 LEDs) |
| 0x1a | SET_RAW_LED | Set individual LED |
| 0x1b | SET_RAW_CLEAR_ALL | Clear all LEDs |
| 0x1c | SET_RAW_FILL_COLOR | Fill all LEDs with color |
| 0x1d | SET_RAW_REFRESH | Refresh display |

### Device Opcodes

| Opcode | Name | Description |
|--------|------|-------------|
| 0x04 | SET_DEVICE_NAME | Set device name |
| 0x05 | GET_DEVICE_SETTINGS | Get device settings |
| 0x06 | SET_DEVICE_SETTINGS | Set device settings |

## NAK (Error) Codes

When a command fails, the lamp responds with a NAK packet:

```
[Request ID] [0x02] [NAK Code]
```

| Code | Name | Description |
|------|------|-------------|
| 0x01 | INVALID_OPCODE | Unknown opcode |
| 0x02 | UNKNOWN_DEVICE_TYPE | Invalid device type |
| 0x03 | INVALID_DEVICE_NAME | Invalid device name |
| 0x07 | INVALID_MOOD_CONFIG | Invalid mood config |
| 0x08 | UNKNOWN_MOOD | Unknown mood ID |
| 0x09 | UNKNOWN_MOOD_CONFIG | Unknown config ID |
| 0x0f | NO_INIT | INIT command not sent |

## Connection Flow

### 1. Discovery

Scan for BLE devices with the ION service UUID or by device name (e.g., "ion", "ion2").

### 2. Connection

Connect to the BLE peripheral and discover services/characteristics.

### 3. Initialization

**CRITICAL**: The INIT command must be sent before any other commands, or the lamp will respond with `NAK (NO_INIT)`.

**INIT Packet**:
```
[Request ID] [0x03] [Device Type]
```

**Device Types**:
- `0x01` - iOS
- `0x02` - Android
- `0x03` - IONODE (Node.js)

**Example**:
```javascript
const initPacket = Buffer.from([reqId, 0x03, 0x03]); // IONODE device type
```

**Response**:
```
[Request ID] [0x03] [Protocol Version (2 bytes LE)] [Firmware Version (2 bytes LE)]
```

### 4. Subscribe to Notifications

Enable notifications on the notify characteristic to receive responses.

### 5. Ready State

After successful INIT, the lamp is ready to accept commands.

## Mood IDs

Moods are identified by numeric IDs:

| ID | Name | Description |
|----|------|-------------|
| 1 | off | Turn off |
| 2 | light | Solid ambient light |
| 3 | digitalrain | Matrix-style falling code |
| 4 | flame | Flickering fire effect |
| 6 | rainbow | Smooth rainbow cycling |
| 7 | weather | Weather display |
| 8 | thermometer | Temperature display |
| 10 | hourglass | Visual countdown timer |
| 11 | lava | Flowing lava lamp effect |
| 12 | lines | Moving line patterns |
| 13 | plasma | Psychedelic plasma waves |
| 14 | sparkle | Twinkling sparkle effect |
| 15 | spiral | Rotating spiral pattern |
| 16 | fireworks | Explosive firework bursts |
| 17 | strobe | Flashing strobe light |
| 18 | pulse | Pulsing brightness effect |
| 19 | rave | Party mode with bass reactive colors |

**Note**: IDs 5 and 9 are unused in the firmware.

## Setting Mood

**Command**: `SET_CURRENT_MOOD`

**Packet**:
```
[Request ID] [0x0f] [Mood ID]
```

**Example** (Set to Rainbow):
```javascript
const packet = Buffer.from([reqId, 0x0f, 6]); // Rainbow mood ID = 6
```

**Response**: `ACK` or `NAK` with error code

## Mood Configuration

Each mood has configurable parameters (brightness, speed, color, etc.). Configs are identified by numeric IDs specific to each mood.

### Setting Config Value

**Command**: `SET_MOOD_CONFIG`

**Packet**:
```
[Request ID] [0x09] [Mood ID] [Config ID] [Value (4 bytes LE)]
```

**Example** (Set brightness to 200 for Light mood):
```javascript
const value = 200;
const valueBytes = [
  value & 0xff,
  (value >> 8) & 0xff,
  (value >> 16) & 0xff,
  (value >> 24) & 0xff,
];
const packet = Buffer.from([
  reqId,
  0x09,  // SET_MOOD_CONFIG
  2,     // Light mood ID
  2,     // Brightness config ID
  ...valueBytes,
]);
```

### Config IDs (Light Mood Example)

| Config ID | Name | Type | Range | Description |
|-----------|------|------|-------|-------------|
| 1 | Preset | uint8 | 1-5 | Light preset (Candle, Incandescent, etc.) |
| 2 | Brightness | uint8 | 0-255 | Overall brightness |
| 3 | Hue | uint16 | 0-360 | Color hue (degrees) |
| 4 | Saturation | uint8 | 0-255 | Color saturation |
| 5 | Low Glow | bool | 0-1 | Low glow mode toggle |

**Note**: Config IDs vary by mood. See `src/lib/mood-configs.ts` for complete mappings.

## Color Control

Colors are controlled via Hue and Saturation configs:

- **Hue** (Config ID 3): 0-360 degrees (0=red, 120=green, 240=blue)
- **Saturation** (Config ID 4): 0-255 (0=white, 255=full color)

**Example** (Set warm white - 2700K):
```javascript
// Hue: 30°, Saturation: 200
await setMoodConfig(moodId, 3, 30);  // Hue
await setMoodConfig(moodId, 4, 200); // Saturation
```

## Raw Mode

Raw mode allows direct control of individual LEDs. The ION lamp has 40 LEDs arranged in 4 sides (10 LEDs per side).

### Setting LED Bank

**Command**: `SET_RAW_BANK`

**Packet**:
```
[Request ID] [0x19] [Bank (0-7)] [R1] [G1] [B1] [R2] [G2] [B2] ... [R5] [G5] [B5]
```

Each bank controls 5 LEDs (15 bytes total: 5 LEDs × 3 colors).

**Example** (Set bank 0 to red):
```javascript
const bank = 0;
const leds = Array(5).fill([255, 0, 0]).flat(); // 5 red LEDs
const packet = Buffer.from([reqId, 0x19, bank, ...leds]);
```

### Refreshing Display

After setting banks, call `SET_RAW_REFRESH` to update the display:

```javascript
const packet = Buffer.from([reqId, 0x1d]); // SET_RAW_REFRESH
```

## Response Handling

### ACK Response

```
[Request ID] [0x01]
```

Indicates successful command execution.

### NAK Response

```
[Request ID] [0x02] [Error Code]
```

Indicates command failure. Check error code for reason.

### Unsolicited Events

Events with Request ID `0xFF` are unsolicited (not in response to a command):

**Mood Changed** (via tap on lamp):
```
[0xFF] [0x0f] [Mood ID]
```

## Timing Considerations

- **Command Timeout**: 5 seconds (if no response received)
- **Request ID Wraparound**: Request IDs cycle 0x00-0xFF
- **Reconnection**: Auto-reconnect attempts every 2 seconds after disconnect

## Error Handling

Common errors and solutions:

1. **NAK (NO_INIT)**: Send INIT command first
2. **NAK (UNKNOWN_MOOD)**: Check mood ID is valid (see Mood IDs table)
3. **NAK (UNKNOWN_MOOD_CONFIG)**: Check config ID is valid for the mood
4. **Connection Timeout**: Ensure lamp is powered on and in range
5. **Write Errors**: Check BLE connection is active

## Implementation Notes

### Request ID Management

Request IDs must be unique per pending request. The implementation uses a counter that wraps:

```typescript
private nextRequestId: number = 0;

private getNextRequestId(): number {
  const id = this.nextRequestId;
  this.nextRequestId = (this.nextRequestId + 1) % 256;
  return id;
}
```

### Callback Pattern

Responses are matched to requests using a callback map:

```typescript
private pendingCallbacks: Map<number, (err: Error | null, data?: Buffer) => void> = new Map();

// Send command
const reqId = this.getNextRequestId();
this.pendingCallbacks.set(reqId, (err, data) => {
  if (err) {
    reject(err);
  } else {
    resolve(data);
  }
});

// Handle response
const callback = this.pendingCallbacks.get(requestId);
if (callback) {
  this.pendingCallbacks.delete(requestId);
  callback(null, responseData);
}
```

## References

- [ionode Library](https://github.com/lavallc/ionode) - Original Node.js implementation
- [ION Protocol Constants](./../src/lib/ionode/constants.ts) - Implementation constants
- [ION Class](./../src/lib/ionode/ion.ts) - Protocol implementation

## Testing

To test protocol commands:

1. Connect to a lamp via the web UI
2. View the activity log at the bottom of the page for command/response details
3. Check server console logs for detailed BLE communication
4. Send commands via UI and observe responses

For low-level testing, use Node.js REPL:

```javascript
const { Ion, createLamp } = require('./src/lib/ionode');
const lamp = createLamp('ion');
await lamp.connect();
await lamp.setMood('rainbow');
```
