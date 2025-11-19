import { Thread, scheduler } from '@/sfc/scheduler';
import { uint, uint8, uint16 } from '@/emulator/types';

// Sony SPC700 audio processor (simplified)
export class SMP {
  thread = new Thread();

  // 64KB audio RAM
  ram = new Uint8Array(64 * 1024);

  // IPL ROM (64 bytes bootloader)
  iplrom = new Uint8Array(64);

  // Registers
  regs = {
    pc: 0,
    a: 0,
    x: 0,
    y: 0,
    sp: 0,
    psw: 0,
  };

  io = {
    // Communication ports with CPU
    apu0: 0,
    apu1: 0,
    apu2: 0,
    apu3: 0,
    cpu0: 0,
    cpu1: 0,
    cpu2: 0,
    cpu3: 0,

    // Control registers
    timersDisable: false,
    ramWritable: true,
    ramDisable: false,
    timersEnable: true,
    iplromEnable: true,
    dspAddr: 0,
  };

  power(reset: boolean): void {
    this.ram.fill(0);

    // Initialize IPL ROM (simplified bootloader)
    this.iplrom.fill(0);

    this.regs.pc = 0xFFC0;
    this.regs.a = 0;
    this.regs.x = 0;
    this.regs.y = 0;
    this.regs.sp = 0xFF;
    this.regs.psw = 0;

    this.io.apu0 = 0;
    this.io.apu1 = 0;
    this.io.apu2 = 0;
    this.io.apu3 = 0;
    this.io.cpu0 = 0;
    this.io.cpu1 = 0;
    this.io.cpu2 = 0;
    this.io.cpu3 = 0;

    this.io.timersDisable = false;
    this.io.ramWritable = true;
    this.io.ramDisable = false;
    this.io.timersEnable = true;
    this.io.iplromEnable = true;
    this.io.dspAddr = 0;

    this.thread.create(24576000); // 24.576 MHz / 12 = ~2.048 MHz
  }

  // Port read (for CPU to read from SMP)
  portRead(port: number): uint8 {
    switch (port & 3) {
      case 0: return this.io.apu0;
      case 1: return this.io.apu1;
      case 2: return this.io.apu2;
      case 3: return this.io.apu3;
      default: return 0;
    }
  }

  // Port write (for CPU to write to SMP)
  portWrite(port: number, data: uint8): void {
    switch (port & 3) {
      case 0: this.io.cpu0 = data; break;
      case 1: this.io.cpu1 = data; break;
      case 2: this.io.cpu2 = data; break;
      case 3: this.io.cpu3 = data; break;
    }
  }

  read(address: uint16): uint8 {
    // IPL ROM region
    if (this.io.iplromEnable && address >= 0xFFC0) {
      return this.iplrom[address & 0x3F];
    }

    // I/O registers
    if (address >= 0xF0 && address <= 0xFF) {
      return this.readIO(address);
    }

    // RAM
    return this.ram[address];
  }

  write(address: uint16, data: uint8): void {
    // I/O registers
    if (address >= 0xF0 && address <= 0xFF) {
      this.writeIO(address, data);
      return;
    }

    // RAM
    if (this.io.ramWritable) {
      this.ram[address] = data;
    }
  }

  readIO(address: uint16): uint8 {
    switch (address) {
      case 0xF4: return this.io.cpu0;
      case 0xF5: return this.io.cpu1;
      case 0xF6: return this.io.cpu2;
      case 0xF7: return this.io.cpu3;
      default: return 0;
    }
  }

  writeIO(address: uint16, data: uint8): void {
    switch (address) {
      case 0xF1: // Control register
        this.io.iplromEnable = !!(data & 0x80);
        break;

      case 0xF2: // DSP address
        this.io.dspAddr = data;
        break;

      case 0xF3: // DSP data
        // Write to DSP
        break;

      case 0xF4: this.io.apu0 = data; break;
      case 0xF5: this.io.apu1 = data; break;
      case 0xF6: this.io.apu2 = data; break;
      case 0xF7: this.io.apu3 = data; break;
    }
  }

  main(): void {
    // Execute one SPC700 instruction (simplified)
    this.step(2);
  }

  step(clocks: uint): void {
    this.thread.clock += clocks;
  }
}

export const smp = new SMP();
