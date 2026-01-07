# ION Lamp Controller

A modern web application for controlling LAVA ION Bluetooth LED lamps. Built with Next.js, TypeScript, and Tailwind CSS, featuring a clean UI for managing multiple lamps simultaneously.

![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38bdf8?style=flat-square&logo=tailwind-css)

<p align="center">
  <img src="public/screenshot.png" alt="ION Lamp Controller Screenshot" width="400">
</p>

## Features

- 🎨 **Multiple Moods**: Control 19+ different lighting moods (Rainbow, Flame, Digital Rain, etc.)
- 💡 **Smart Presets**: Pre-configured light presets plus custom color temperature options (2700K-6500K)
- 🔄 **Multi-Lamp Support**: Control unlimited lamps simultaneously with automatic synchronization
- 🔌 **Auto-Connect**: Automatically connects to enabled lamps and maintains connections
- 📊 **Activity Logging**: Real-time activity log for debugging and monitoring
- 🎛️ **Dynamic Controls**: Mood-specific controls (brightness, speed, color, toggles)
- 📱 **Responsive UI**: Modern, dark-themed interface optimized for desktop and mobile
- ⚡ **Real-time Updates**: Live status updates and instant feedback

## Prerequisites

- **Node.js** 18+ and **pnpm** (or npm/yarn)
- **macOS** or **Linux** (Windows requires additional Bluetooth setup)
- **Bluetooth adapter** with BLE support
- **LAVA ION** Bluetooth LED lamp(s)

### macOS Setup

On macOS, you may need to grant your terminal (or your IDE) Bluetooth permissions:

1. System Settings → Privacy & Security → Bluetooth
2. Enable access for your terminal application

### Linux Setup

On Linux, you'll need to run with appropriate permissions:

```bash
# Install required packages (Ubuntu/Debian)
sudo apt-get install bluetooth bluez libbluetooth-dev

# Run with Bluetooth permissions
sudo setcap cap_net_raw+eip $(eval readlink -f $(which node))
```

## Installation

1. **Clone the repository** (or download the project)

```bash
git clone <repository-url>
cd ion
```

2. **Install dependencies**

```bash
pnpm install
# or
npm install
```

3. **Configure lamp names** (optional)

Create a `.env.local` file in the project root:

```env
LAMP_NAMES=ion,ion2
```

You can specify any number of lamps as a comma-separated list:

```env
LAMP_NAMES=ion,ion2,bedroom,livingroom,kitchen
```

If not set, defaults to `"ion"` (single lamp). Lamp IDs are automatically generated from names (lowercased, spaces replaced with hyphens).

4. **Start the development server**

```bash
pnpm dev
# or
npm run dev
```

5. **Open your browser**

Navigate to [http://localhost:3000](http://localhost:3000)

## Usage

### Connecting to Lamps

1. **Enable lamps**: Toggle the switches next to each lamp name to enable/disable
2. **Auto-connect**: Enabled lamps will automatically connect when available
3. **Status indicators**:
   - 🟢 Green = Connected
   - 🟡 Yellow = Connecting
   - ⚪ Gray = Disconnected/Off

### Controlling Lamps

- **Power Controls**: Use the large On/Off buttons to turn lamps on/off
- **Mood Selection**: Click any mood icon to activate that mood
- **Mood Controls**: Adjust sliders, toggles, and presets for the active mood
- **Sync Mode**: When multiple lamps are enabled, they automatically sync

### Light Mood Presets

The Light mood includes:

- **Firmware Presets**: Candle, Incandescent, Fluorescent, Blue Sky, Sunlight
- **Color Temperature Presets**: Warm 2700K, Soft 3000K, Neutral 4000K, Cool 5000K, Daylight 6500K
- **Custom Color**: Select "Custom" to use hue/saturation sliders for any color

## Project Structure

```
ion/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── api/               # API routes (server-side)
│   │   │   └── lamp/         # Lamp control endpoints
│   │   ├── layout.tsx         # Root layout with providers
│   │   └── page.tsx           # Main application page
│   ├── components/            # React components
│   │   ├── ui/               # Reusable UI components
│   │   │   ├── Slider.tsx    # Slider component
│   │   │   └── Toast.tsx     # Toast notifications
│   │   ├── ActivityLog.tsx   # Activity log viewer
│   │   ├── LampSelector.tsx  # Lamp selection/connection UI
│   │   ├── MoodControls.tsx  # Dynamic mood controls
│   │   ├── MoodGrid.tsx      # Mood selection grid
│   │   └── PowerControls.tsx # On/Off buttons
│   ├── lib/                   # Core libraries
│   │   ├── ionode/          # ION protocol implementation
│   │   │   ├── constants.ts  # BLE UUIDs, opcodes, mood IDs
│   │   │   ├── ion.ts        # Ion class (BLE communication)
│   │   │   └── index.ts      # Exports
│   │   ├── ble-manager.ts    # BLE scanning coordinator
│   │   ├── lamp-manager.ts   # Multi-lamp state manager
│   │   ├── activity-log.ts   # Activity logging system
│   │   └── mood-configs.ts   # Mood control definitions
│   └── types/                 # TypeScript type definitions
│       └── lamp.ts           # Lamp-related types
├── __tests__/                 # Jest test files
├── docs/                      # Documentation
│   ├── BLUETOOTH_PROTOCOL.md # BLE protocol details
│   └── ARCHITECTURE.md       # Architecture documentation
├── package.json
├── tsconfig.json
└── next.config.ts
```

## Available Scripts

- `pnpm dev` - Start development server
- `pnpm build` - Build for production
- `pnpm start` - Start production server
- `pnpm lint` - Run ESLint
- `pnpm lint:fix` - Fix ESLint errors
- `pnpm format` - Format code with Prettier
- `pnpm test` - Run tests
- `pnpm test:watch` - Run tests in watch mode

## API Endpoints

All API endpoints are server-side only (Next.js API routes):

- `GET /api/lamp/ids` - Get available lamp IDs (from LAMP_NAMES env var)
- `POST /api/lamp/connect` - Connect to lamp(s)
- `POST /api/lamp/disconnect` - Disconnect from lamp(s)
- `POST /api/lamp/mood` - Set mood
- `POST /api/lamp/config` - Set mood configuration
- `GET /api/lamp/status` - Get lamp status
- `GET /api/lamp/logs` - Get activity logs
- `DELETE /api/lamp/logs` - Clear activity logs

See [ARCHITECTURE.md](./docs/ARCHITECTURE.md) for detailed API documentation.

## Bluetooth Protocol

The application communicates with ION lamps using Bluetooth Low Energy (BLE) and the Lumen protocol. For detailed protocol documentation, see:

- **[BLUETOOTH_PROTOCOL.md](./docs/BLUETOOTH_PROTOCOL.md)** - Complete protocol reference

Key details:

- **Service UUID**: `2e8b0001c4b743f1bbdd6285294a4116`
- **Write Characteristic**: `2e8b0002c4b743f1bbdd6285294a4116`
- **Notify Characteristic**: `2e8b0003c4b743f1bbdd6285294a4116`

## Architecture

The application uses a layered architecture:

1. **Frontend** (React/Next.js) - UI components and state management
2. **API Layer** (Next.js API Routes) - Server-side endpoints
3. **Lamp Manager** - Singleton managing multiple lamp connections
4. **BLE Manager** - Coordinates BLE scanning and connections
5. **ION Protocol** - Low-level BLE communication

For detailed architecture documentation, see **[ARCHITECTURE.md](./docs/ARCHITECTURE.md)**.

## Troubleshooting

### Lamps Won't Connect

1. **Check Bluetooth**: Ensure Bluetooth is enabled on your system
2. **Check Permissions**: On macOS, grant Bluetooth permissions to your terminal/IDE
3. **Check Lamp Names**: Verify lamp names match your `.env.local` configuration
4. **Check Activity Log**: View the activity log at the bottom of the page for error messages
5. **Restart**: Try disconnecting and reconnecting lamps

### Build Errors

- **Native Module Errors**: Ensure `@abandonware/noble` is properly installed
- **Type Errors**: Run `pnpm install` to ensure all dependencies are installed
- **Permission Errors**: On Linux, ensure Node.js has Bluetooth capabilities

### Performance Issues

- **Multiple Lamps**: Connection time increases with more lamps
- **BLE Scanning**: First connection may take 10-30 seconds
- **Reconnection**: Auto-reconnect attempts every 2 seconds after disconnect

## Development

### Adding New Moods

1. Add mood ID to `src/lib/ionode/constants.ts` (`MOOD_IDS`)
2. Add mood configuration to `src/lib/mood-configs.ts` (`MOOD_CONFIGS`)
3. Add mood icon/name to the `MoodGrid` component

### Adding New Controls

1. Define control in `src/lib/mood-configs.ts`
2. Add control rendering in `src/components/MoodControls.tsx`
3. Update API route if needed (`src/app/api/lamp/config/route.ts`)

### Testing

Tests use Jest and React Testing Library:

```bash
pnpm test              # Run all tests
pnpm test:watch        # Watch mode
```

Test files are located in `__tests__/` and mirror the `src/` structure.

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Run `pnpm lint` and `pnpm test`
6. Submit a pull request

## License

This project is based on the [ionode](https://github.com/lavallc/ionode) library. Please refer to the original library's license for protocol-related code.

## Acknowledgments

- [ION Kickstarter Campaign](https://www.kickstarter.com/projects/lavallc/ion-a-music-detecting-mood-light-with-bluetooth-lo) - The original 2014 crowdfunding campaign that brought the ION lamp to life
- [ionode](https://github.com/lavallc/ionode) - Original Node.js library for ION lamps
- [@abandonware/noble](https://github.com/abandonware/noble) - BLE library for Node.js
- [LAVA](https://www.lavalamp.com/) - ION lamp manufacturer

## Related Documentation

- [Bluetooth Protocol Documentation](./docs/BLUETOOTH_PROTOCOL.md)
- [Architecture Documentation](./docs/ARCHITECTURE.md)
