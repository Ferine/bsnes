import { WDC65816 } from '@/processor/wdc65816/cpu';
import { Thread, scheduler } from '@/sfc/scheduler';
import { uint, uint8, uint32 } from '@/emulator/types';

export class CPU extends WDC65816 {
  thread = new Thread();
  wram = new Uint8Array(128 * 1024); // 128KB Work RAM

  io = {
    wramAddress: 0,
    hirqEnable: false,
    virqEnable: false,
    irqEnable: false,
    nmiEnable: false,
    autoJoypadPoll: false,
    pio: 0xff,
  };

  status = {
    interruptPending: false,
    nmiPending: false,
    irqPending: false,
  };

  power(reset: boolean): void {
    super.power();
    this.wram.fill(0);

    this.io.wramAddress = 0;
    this.io.hirqEnable = false;
    this.io.virqEnable = false;
    this.io.irqEnable = false;
    this.io.nmiEnable = false;
    this.io.autoJoypadPoll = false;
    this.io.pio = 0xff;

    this.status.interruptPending = false;
    this.status.nmiPending = false;
    this.status.irqPending = false;

    this.thread.create(21477272); // ~21.47 MHz master clock / ~3.58 MHz CPU
  }

  // Implement abstract methods from WDC65816
  idle(): void {
    this.step(6);
  }

  read(addr: uint32): uint8 {
    this.step(6);
    return this.readBus(addr);
  }

  write(addr: uint32, data: uint8): void {
    this.step(6);
    this.writeBus(addr, data);
  }

  lastCycle(): void {
    // Check for interrupts
  }

  interruptPending(): boolean {
    return this.status.interruptPending;
  }

  synchronizing(): boolean {
    return scheduler.synchronizing();
  }

  // Bus read/write
  readBus(addr: uint32): uint8 {
    const bank = (addr >> 16) & 0xFF;
    const address = addr & 0xFFFF;

    // WRAM mapping: $7E0000-$7FFFFF and mirrors
    if (bank === 0x7E || bank === 0x7F) {
      return this.wram[addr & 0x1FFFF];
    }

    // Low RAM mirror: $0000-$1FFF in banks $00-$3F and $80-$BF
    if ((bank <= 0x3F || (bank >= 0x80 && bank <= 0xBF)) && address < 0x2000) {
      return this.wram[address & 0x1FFF];
    }

    // Cartridge ROM/SRAM mapping would go here
    // For now, return open bus
    return 0xFF;
  }

  writeBus(addr: uint32, data: uint8): void {
    const bank = (addr >> 16) & 0xFF;
    const address = addr & 0xFFFF;

    // WRAM mapping
    if (bank === 0x7E || bank === 0x7F) {
      this.wram[addr & 0x1FFFF] = data;
      return;
    }

    // Low RAM mirror
    if ((bank <= 0x3F || (bank >= 0x80 && bank <= 0xBF)) && address < 0x2000) {
      this.wram[address & 0x1FFF] = data;
      return;
    }

    // PPU/APU/CPU registers would go here ($2000-$5FFF)
  }

  step(clocks: uint): void {
    this.thread.clock += clocks;
  }

  main(): void {
    // Main CPU loop - execute one instruction
    this.instruction();
  }
}

export const cpu = new CPU();
