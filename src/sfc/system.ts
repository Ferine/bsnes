import { cpu } from './cpu/cpu';
import { ppu } from './ppu/ppu';
import { smp } from './smp/smp';
import { dsp } from './dsp/dsp';
import { cartridge, CartridgeRegion } from './cartridge/cartridge';
import { scheduler } from './scheduler';
import { platform } from '@/emulator/platform';

export class System {
  loaded: boolean = false;
  region: CartridgeRegion = CartridgeRegion.NTSC;

  // Timing constants
  cpuFrequency: number = 21477272; // ~21.47 MHz master clock

  get frameRate(): number {
    return this.region === CartridgeRegion.NTSC ? 60.0988 : 50.0070;
  }

  get masterClock(): number {
    return this.region === CartridgeRegion.NTSC ? 21477272 : 21281370;
  }

  power(reset: boolean = false): void {
    if (!reset) {
      cpu.power(false);
      ppu.power(false);
      smp.power(false);
      dsp.power(false);
    }

    cartridge.power(reset);

    // Reset vectors
    if (cartridge.loaded) {
      // Load reset vector from cartridge
      const resetVector = this.readCartridge(0x00FFFC) | (this.readCartridge(0x00FFFD) << 8);
      cpu.r.pc.w = resetVector;
    }
  }

  load(romData: Uint8Array): boolean {
    const success = cartridge.load(romData);
    if (!success) {
      return false;
    }

    this.region = cartridge.info.region;
    this.loaded = true;

    this.power(false);

    return true;
  }

  run(): void {
    if (!this.loaded) return;

    // Run one frame
    const masterClocksPerFrame = Math.floor(this.masterClock / this.frameRate);

    scheduler.mode = 0; // Run mode

    while (cpu.thread.clock < masterClocksPerFrame) {
      cpu.main();

      // Synchronize other components
      if (smp.thread.clock < cpu.thread.clock) {
        smp.main();
      }

      if (ppu.thread.clock < cpu.thread.clock) {
        ppu.main();
      }
    }

    // Reset clocks for next frame
    cpu.thread.clock -= masterClocksPerFrame;
    smp.thread.clock -= masterClocksPerFrame;
    ppu.thread.clock -= masterClocksPerFrame;

    // Render frame
    ppu.renderFrame();
  }

  readCartridge(address: number): number {
    if (!cartridge.loaded) return 0xFF;

    // Map address based on mapper type
    let romAddress: number;
    if (cartridge.info.mapper === 0) { // LoROM
      romAddress = cartridge.mapLoROM(address);
    } else { // HiROM
      romAddress = cartridge.mapHiROM(address);
    }

    if (romAddress !== 0xFFFFFF) {
      return cartridge.readROM(romAddress);
    }

    return 0xFF;
  }

  serialize(): any {
    return {
      cpu: {
        wram: Array.from(cpu.wram),
        registers: {
          pc: cpu.r.pc.d,
          a: cpu.r.a.w,
          x: cpu.r.x.w,
          y: cpu.r.y.w,
          s: cpu.r.s.w,
          d: cpu.r.d.w,
          b: cpu.r.b,
          p: cpu.r.p.toByte(),
          e: cpu.r.e,
        }
      },
      ppu: {
        vram: Array.from(ppu.vram),
        cgram: Array.from(ppu.cgram),
        oam: Array.from(ppu.oam),
      },
      smp: {
        ram: Array.from(smp.ram),
        registers: smp.regs,
      }
    };
  }

  unserialize(state: any): void {
    if (state.cpu) {
      cpu.wram.set(state.cpu.wram);
      if (state.cpu.registers) {
        cpu.r.pc.d = state.cpu.registers.pc;
        cpu.r.a.w = state.cpu.registers.a;
        cpu.r.x.w = state.cpu.registers.x;
        cpu.r.y.w = state.cpu.registers.y;
        cpu.r.s.w = state.cpu.registers.s;
        cpu.r.d.w = state.cpu.registers.d;
        cpu.r.b = state.cpu.registers.b;
        cpu.r.p.fromByte(state.cpu.registers.p);
        cpu.r.e = state.cpu.registers.e;
      }
    }

    if (state.ppu) {
      ppu.vram.set(state.ppu.vram);
      ppu.cgram.set(state.ppu.cgram);
      ppu.oam.set(state.ppu.oam);
    }

    if (state.smp) {
      smp.ram.set(state.smp.ram);
      smp.regs = state.smp.registers;
    }
  }
}

export const system = new System();
