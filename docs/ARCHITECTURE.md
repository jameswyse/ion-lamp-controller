# Architecture Documentation

This document describes the architecture and design decisions of the ION Lamp Controller application.

## Overview

The application is built as a Next.js web application with a client-server architecture:

- **Frontend**: React components with client-side state management
- **Backend**: Next.js API routes handling BLE communication
- **BLE Layer**: Native Node.js modules for Bluetooth Low Energy

## Architecture Layers

```
┌─────────────────────────────────────────┐
│         Frontend (React/Next.js)        │
│  - UI Components                         │
│  - Client State                          │
│  - API Calls                             │
└──────────────┬──────────────────────────┘
               │ HTTP/JSON
┌──────────────▼──────────────────────────┐
│      API Layer (Next.js API Routes)     │
│  - /api/lamp/connect                    │
│  - /api/lamp/mood                       │
│  - /api/lamp/config                     │
│  - /api/lamp/status                      │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│         Lamp Manager (Singleton)         │
│  - Multi-lamp coordination               │
│  - State management                      │
│  - Event handling                        │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│      BLE Manager (Singleton)             │
│  - BLE scanning coordination             │
│  - Peripheral discovery                  │
│  - Event listener management             │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│      ION Protocol Layer                  │
│  - Ion class (per lamp)                  │
│  - Packet encoding/decoding               │
│  - Request/response matching              │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│    @abandonware/noble (Native BLE)      │
│  - Bluetooth Low Energy                  │
│  - Peripheral communication               │
└─────────────────────────────────────────┘
```

## Core Components

### 1. Frontend (`src/app/page.tsx`)

The main application page manages:
- **Lamp State**: Connection status, current mood, enabled lamps
- **UI State**: Selected mood, loading states, settings
- **API Communication**: Calls to Next.js API routes
- **Local Storage**: Persists enabled lamp preferences

**Key Features**:
- Auto-connect on mount (based on saved settings)
- Polling for status updates (every 2 seconds)
- Error handling with toast notifications

### 2. API Routes (`src/app/api/lamp/*`)

Server-side endpoints that handle BLE operations:

#### `/api/lamp/connect`
- **Method**: POST
- **Body**: `{ target: LampId | "all" }`
- **Action**: Connects to specified lamp(s)

#### `/api/lamp/disconnect`
- **Method**: POST
- **Body**: `{ target: LampId | "all" }`
- **Action**: Disconnects from specified lamp(s)

#### `/api/lamp/mood`
- **Method**: POST
- **Body**: `{ target: LampTarget, mood: MoodName }`
- **Action**: Sets mood on target lamp(s)

#### `/api/lamp/config`
- **Method**: POST
- **Body**: `{ target, mood, option, value?, hue?, saturation? }`
- **Action**: Sets mood configuration (slider, toggle, preset, or color)

#### `/api/lamp/status`
- **Method**: GET
- **Response**: `{ success: true, data: { lamps: Record<LampId, LampState> } }`
- **Action**: Returns current state of all lamps

#### `/api/lamp/logs`
- **Method**: GET (with optional `?afterId=X`)
- **Response**: `{ success: true, data: { entries: LogEntry[] } }`
- **Method**: DELETE
- **Action**: Clears activity log

### 3. Lamp Manager (`src/lib/lamp-manager.ts`)

**Singleton Pattern**: Ensures only one instance manages all lamps.

**Responsibilities**:
- Create and manage `Ion` instances for each lamp
- Coordinate multi-lamp operations (connect, disconnect, set mood)
- Maintain lamp state (connection status, current mood)
- Handle events from `Ion` instances
- Provide unified API for API routes

**Key Methods**:
- `connect(target)` - Connect to lamp(s)
- `disconnect(target)` - Disconnect from lamp(s)
- `setMood(target, mood)` - Set mood on lamp(s)
- `setMoodConfigValue(target, mood, controlName, value)` - Set config value
- `setMoodConfigColor(target, mood, controlName, hue, sat)` - Set color
- `getStates()` - Get all lamp states

**State Management**:
- Uses `Map<LampId, LampState>` for efficient lookups
- Updates state on events (connected, disconnected, mood_changed, error)

### 4. BLE Manager (`src/lib/ble-manager.ts`)

**Singleton Pattern**: Coordinates BLE scanning across multiple lamp connections.

**Problem Solved**: 
- `@abandonware/noble` is a singleton
- Multiple lamps trying to scan simultaneously causes conflicts
- Event listeners accumulate if not managed properly

**Solution**:
- Single instance manages all scanning
- Tracks pending connections
- Starts/stops scanning based on pending connections
- Caches discovered peripherals
- Cleans up event listeners properly

**Key Methods**:
- `scanForLamp(name, timeout)` - Scan for lamp by name
- `clearPeripheral(name)` - Remove from cache on disconnect
- `isBluetoothReady()` - Check if Bluetooth is powered on

**Scanning Logic**:
1. Check cache first (if already discovered)
2. Add to pending connections map
3. Start scanning if not already scanning
4. On discovery, resolve promise and remove from pending
5. Stop scanning when no pending connections

### 5. ION Protocol (`src/lib/ionode/ion.ts`)

**Class**: `Ion` extends `EventEmitter`

**Responsibilities**:
- BLE connection management
- Packet encoding/decoding
- Request/response matching
- Protocol initialization
- Auto-reconnection

**Key Methods**:
- `connect()` - Connect to lamp
- `disconnect()` - Disconnect from lamp
- `setMood(moodName)` - Set mood
- `setMoodConfigValue(mood, configId, value)` - Set config
- `setRawFillColor(color)` - Raw mode: fill all LEDs

**Request/Response Matching**:
- Uses request ID (0x00-0xFF) to match responses
- Maintains `pendingCallbacks` map
- Timeout after 5 seconds if no response

**Event Emitter Events**:
- `discovered` - Lamp found during scan
- `connected` - Connected to peripheral
- `ready` - Initialized and ready for commands
- `disconnected` - Disconnected from lamp
- `error` - Error occurred
- `mood_changed` - Mood changed (via tap or command)

### 6. Activity Log (`src/lib/activity-log.ts`)

**Singleton Pattern**: Centralized logging system.

**Features**:
- Circular buffer (last 100 entries)
- Multiple log levels (info, error, command, response, success)
- Console output for server-side debugging
- API endpoint for frontend consumption

**Log Levels**:
- `info` - General information
- `error` - Errors and failures
- `command` - Commands sent to lamp (→)
- `response` - Responses from lamp (←)
- `success` - Successful operations (✓)

## Data Flow

### Connection Flow

```
User enables lamp
  ↓
Frontend: handleToggleLamp()
  ↓
API: POST /api/lamp/connect
  ↓
LampManager: connect(target)
  ↓
Ion: connect()
  ↓
BleManager: scanForLamp(name)
  ↓
noble: startScanning()
  ↓
noble: discover event
  ↓
BleManager: resolve(peripheral)
  ↓
Ion: connectToPeripheral()
  ↓
Ion: discoverCharacteristics()
  ↓
Ion: initializeProtocol() [INIT command]
  ↓
Ion: emit('ready')
  ↓
LampManager: updateState(status: 'connected')
  ↓
Frontend: Poll /api/lamp/status
  ↓
UI: Update connection status
```

### Setting Mood Flow

```
User selects mood
  ↓
Frontend: handleSelectMood(mood)
  ↓
API: POST /api/lamp/mood
  ↓
LampManager: setMood(target, mood)
  ↓
For each target lamp:
  Ion: setMood(moodName)
    ↓
  Ion: sendCommand(SET_CURRENT_MOOD, [moodId])
    ↓
  Ion: writeCharacteristic.write(packet)
    ↓
  Lamp: Process command
    ↓
  Lamp: Send ACK/NAK
    ↓
  Ion: handleNotification(data)
    ↓
  Ion: emit('mood_changed', moodName)
    ↓
LampManager: updateState(currentMood: mood)
  ↓
Frontend: Poll /api/lamp/status
  ↓
UI: Update mood display
```

## State Management

### Server-Side State

**LampManager** maintains:
- `Map<LampId, Ion>` - Active lamp instances
- `Map<LampId, LampState>` - Current state of each lamp

**BleManager** maintains:
- `Map<string, Peripheral>` - Discovered peripherals cache
- `Map<string, PendingConnection>` - Pending scan requests

**ActivityLog** maintains:
- `LogEntry[]` - Circular buffer of log entries

### Client-Side State

**page.tsx** maintains:
- `lamps` - Lamp states from server
- `enabledLamps` - User preferences (persisted to localStorage)
- `selectedMood` - Currently selected mood in UI
- `isLoading` - Loading state for API calls
- `settingsLoaded` - Flag to prevent premature auto-connect

## Design Patterns

### Singleton Pattern

Used for:
- **LampManager**: Single instance manages all lamps
- **BleManager**: Single instance coordinates BLE scanning
- **ActivityLog**: Single instance for centralized logging

**Benefits**:
- Prevents multiple instances causing conflicts
- Centralized state management
- Efficient resource usage

### Event Emitter Pattern

Used in:
- **Ion class**: Emits events for connection state, mood changes, errors

**Benefits**:
- Decoupled communication
- Easy to add listeners
- Standard Node.js pattern

### Factory Pattern

Used for:
- `createLamp(name)` - Creates new `Ion` instance

**Benefits**:
- Consistent instance creation
- Easy to extend with additional setup

## Error Handling

### Connection Errors

- **Scan Timeout**: 30 seconds default, shows error toast
- **Connection Failed**: Logged to activity log, error toast shown
- **Bluetooth Off**: Detected via noble state, all pending connections rejected

### Command Errors

- **NAK Response**: Error code logged, error toast shown
- **Timeout**: 5 seconds per command, error logged
- **Not Initialized**: INIT command sent automatically on first command

### Auto-Reconnection

- **Enabled**: `setAutoReconnect(true)` on lamp creation
- **Delay**: 2 seconds after disconnect
- **Retry**: Continues until manually disconnected

## Performance Considerations

### BLE Scanning

- **Single Scan**: Only one scan active at a time (managed by BleManager)
- **Caching**: Discovered peripherals cached to avoid re-scanning
- **Timeout**: 30 seconds per scan attempt

### Status Polling

- **Interval**: 2 seconds (configurable in `page.tsx`)
- **Efficient**: Only fetches state, no heavy operations
- **Stops**: On component unmount

### State Updates

- **Batched**: Multiple lamp updates batched via `Promise.all()`
- **Minimal Re-renders**: React state updates only when needed
- **Local Storage**: Settings persisted to avoid unnecessary API calls

## Security Considerations

### Server-Side Only BLE

- BLE operations run server-side only (Next.js API routes)
- Frontend cannot directly access Bluetooth
- Prevents security issues with browser Bluetooth APIs

### Input Validation

- API routes validate all inputs
- Type checking via TypeScript
- Error handling for invalid requests

### Error Messages

- User-friendly error messages in toasts
- Detailed errors in activity log (server-side)
- No sensitive information exposed to frontend

## Testing Strategy

### Unit Tests

- **Components**: React Testing Library for UI components
- **Libraries**: Jest for utility functions
- **Coverage**: Key components and libraries tested

### Integration Tests

- **API Routes**: Test API endpoints with mock lamp manager
- **State Management**: Test state updates and event handling

### Manual Testing

- **BLE Communication**: Requires physical lamps
- **Activity Log**: Monitor for errors and unexpected behavior
- **UI**: Test all user interactions

## Future Improvements

### Potential Enhancements

1. **WebSocket**: Replace polling with WebSocket for real-time updates
2. **Offline Support**: Cache last known state, queue commands
3. **Multiple Lamp Types**: Support for other LAVA lamp models
4. **Preset Management**: Save/load custom presets
5. **Scheduling**: Schedule mood changes at specific times
6. **Scene Management**: Create scenes with multiple moods/configs

### Performance Optimizations

1. **Connection Pooling**: Reuse connections when possible
2. **Batch Commands**: Send multiple config changes in one packet
3. **Debouncing**: Debounce rapid slider changes
4. **Virtual Scrolling**: For activity log with many entries

## Dependencies

### Core Dependencies

- **next**: Next.js framework
- **react**: React library
- **@abandonware/noble**: BLE library for Node.js

### Development Dependencies

- **typescript**: Type safety
- **tailwindcss**: Styling
- **jest**: Testing framework
- **eslint**: Linting
- **prettier**: Code formatting

## Configuration

### Environment Variables

- `LAMP_NAMES`: Comma-separated list of lamp names (default: "ion")
  - Example: `LAMP_NAMES=ion,ion2,bedroom,office`

### Next.js Configuration

- `serverExternalPackages`: Externalizes native BLE modules
- Prevents bundling issues with native dependencies

## References

- [Next.js Documentation](https://nextjs.org/docs)
- [React Documentation](https://react.dev)
- [@abandonware/noble](https://github.com/abandonware/noble)
- [Bluetooth Protocol Documentation](./BLUETOOTH_PROTOCOL.md)
