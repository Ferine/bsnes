# bsnes-ts

A Super Nintendo Entertainment System (SNES) emulator written in pure TypeScript, ported from the original bsnes C++ codebase.

## Features

- ✅ **WDC65816 CPU Core** - Full 16-bit CPU emulation
- ✅ **PPU Graphics** - Picture Processing Unit for video rendering
- ✅ **SMP/DSP Audio** - Sound processor and digital signal processor
- ✅ **Cartridge Support** - LoROM and HiROM mapper support
- ✅ **Save States** - Save and load your progress
- ✅ **Web-Based** - Runs entirely in your browser
- ✅ **Keyboard Controls** - Full gamepad mapping to keyboard

## Getting Started

### Prerequisites

- Node.js 18 or higher
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build:bundle
```

### Usage

1. Open the development server (usually http://localhost:3000)
2. Click "Load ROM" and select a .sfc or .smc SNES ROM file
3. The emulator will start automatically
4. Use the keyboard controls to play

## Keyboard Controls

| SNES Button | Keyboard Key |
|-------------|--------------|
| D-Pad       | Arrow Keys   |
| A Button    | X            |
| B Button    | Z            |
| X Button    | S            |
| Y Button    | A            |
| L Trigger   | D            |
| R Trigger   | C            |
| Start       | Enter        |
| Select      | Right Shift  |

## Project Structure

```
src/
├── emulator/       # Core emulator interfaces
│   ├── types.ts    # TypeScript type definitions
│   ├── platform.ts # Platform abstraction
│   └── memory.ts   # Memory system
├── processor/      # CPU cores
│   └── wdc65816/   # WDC65816 CPU implementation
├── sfc/            # Super Famicom/SNES components
│   ├── cpu/        # Main CPU
│   ├── ppu/        # Graphics processor
│   ├── smp/        # Sound processor
│   ├── dsp/        # Audio DSP
│   ├── cartridge/  # ROM/RAM management
│   ├── scheduler.ts # Thread scheduler
│   └── system.ts   # Main system
├── ui/             # User interface
│   └── web-platform.ts # Web Canvas/Audio platform
└── main.ts         # Entry point
```

## Technical Details

### Architecture

The emulator is organized into several key components:

- **CPU (WDC65816)**: The main 16-bit processor that executes SNES game code
- **PPU**: Picture Processing Unit handles all graphics rendering
- **SMP (SPC700)**: The Sony SPC700 audio coprocessor
- **DSP**: Digital Signal Processor for audio generation
- **Cartridge**: Handles ROM loading and memory mapping
- **Scheduler**: Manages timing and synchronization between components

### Memory Mapping

- **LoROM**: ROM mapped to $8000-$FFFF in banks $00-$7D and $80-$FF
- **HiROM**: ROM mapped linearly to banks $C0-$FF
- **WRAM**: 128KB work RAM at $7E0000-$7FFFFF

### Video Output

- Resolution: 256×224 (NTSC) or 256×240 (PAL)
- Color: RGB555 format (32768 colors)
- Output: HTML5 Canvas with pixelated rendering

### Audio Output

- Sample Rate: 32kHz
- Channels: Stereo (2 channels)
- Output: Web Audio API

## Development

### Building

```bash
# TypeScript compilation
npm run build

# Bundle for web
npm run build:bundle

# Development mode with hot reload
npm run dev
```

### Code Style

- TypeScript with strict mode enabled
- ES2022 target
- ESM modules

## Limitations

This is a simplified port focusing on essential SNES emulation. Some features from the original bsnes are not included:

- ❌ Special chip support (SuperFX, SA-1, etc.)
- ❌ Game Boy cartridge slot emulation
- ❌ Advanced PPU features
- ❌ Cycle-accurate timing (uses simplified timing)
- ❌ Accurate CPU instruction timing
- ❌ Full SPC700/DSP implementation

## License

This project is licensed under the GPLv3 License - see the LICENSE file for details.

Based on bsnes by byuu and the bsnes team.

## Acknowledgments

- **byuu** - Original bsnes author
- **bsnes team** - Continued development of bsnes
- All contributors to the SNES emulation community

## Links

- [Original bsnes](https://github.com/bsnes-emu/bsnes)
- [SNES Development Wiki](https://wiki.superfamicom.org/)
