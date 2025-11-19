import { Thread, scheduler } from '@/sfc/scheduler';
import { uint, uint8, uint16 } from '@/emulator/types';
import { platform } from '@/emulator/platform';

export class PPU {
  thread = new Thread();

  // Video RAM (64KB)
  vram = new Uint16Array(64 * 1024);

  // Color RAM (512 bytes = 256 colors * 15-bit RGB)
  cgram = new Uint16Array(256);

  // Object Attribute Memory (544 bytes)
  oam = new Uint8Array(544);

  // Output buffer (512x480 max resolution)
  output = new Uint16Array(512 * 480);

  io = {
    displayDisable: false,
    displayBrightness: 15,
    bgMode: 0,
    vramAddress: 0,
    cgramAddress: 0,
    oamAddress: 0,
  };

  display = {
    width: 256,
    height: 224,
    interlace: false,
    overscan: false,
  };

  power(reset: boolean): void {
    this.vram.fill(0);
    this.cgram.fill(0);
    this.oam.fill(0);
    this.output.fill(0);

    this.io.displayDisable = true;
    this.io.displayBrightness = 0;
    this.io.bgMode = 0;
    this.io.vramAddress = 0;
    this.io.cgramAddress = 0;
    this.io.oamAddress = 0;

    this.thread.create(21477272);
  }

  readIO(address: uint, data: uint8): uint8 {
    switch (address & 0xFFFF) {
      // RDNMI - NMI flag and version
      case 0x4210:
        return 0x02; // Version 2

      // STAT77 - PPU1 status
      case 0x4213:
        return 0;

      // STAT78 - PPU2 status
      case 0x4212: {
        let result = 0;
        // Bit 7: V-Blank
        // Bit 6: H-Blank
        // Bit 0: Auto joypad read in progress
        return result;
      }

      default:
        return data;
    }
  }

  writeIO(address: uint, data: uint8): void {
    switch (address & 0xFFFF) {
      // INIDISP - Screen display
      case 0x2100:
        this.io.displayDisable = !!(data & 0x80);
        this.io.displayBrightness = data & 0x0F;
        break;

      // BGMODE - BG mode and character size
      case 0x2105:
        this.io.bgMode = data & 0x07;
        break;

      // VMAIN - Video port control
      case 0x2115:
        // VRAM increment mode
        break;

      // VMADDL/VMADDH - VRAM address
      case 0x2116:
        this.io.vramAddress = (this.io.vramAddress & 0xFF00) | data;
        break;
      case 0x2117:
        this.io.vramAddress = (this.io.vramAddress & 0x00FF) | (data << 8);
        break;

      // VMDATAL/VMDATAH - VRAM data write
      case 0x2118:
        this.vram[this.io.vramAddress] = (this.vram[this.io.vramAddress] & 0xFF00) | data;
        this.io.vramAddress++;
        break;
      case 0x2119:
        this.vram[this.io.vramAddress] = (this.vram[this.io.vramAddress] & 0x00FF) | (data << 8);
        this.io.vramAddress++;
        break;

      // CGADD - Color RAM address
      case 0x2121:
        this.io.cgramAddress = data;
        break;

      // CGDATA - Color RAM data
      case 0x2122:
        // Write 15-bit color (2 writes per color)
        break;
    }
  }

  main(): void {
    // Simplified PPU cycle - would render scanlines here
    this.step(1);
  }

  step(clocks: uint): void {
    this.thread.clock += clocks;
  }

  renderFrame(): void {
    // Clear to backdrop color
    const backdropColor = this.cgram[0];
    this.output.fill(backdropColor);

    // Render would happen here...
    // For now, just output the framebuffer

    if (platform) {
      platform.videoFrame(
        this.output,
        this.display.width * 2, // pitch (bytes per line)
        this.display.width,
        this.display.height,
        1 // scale
      );
    }
  }
}

export const ppu = new PPU();
