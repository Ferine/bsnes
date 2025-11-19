import { uint, uint8, uint16, uint32, int8, int16 } from '@/emulator/types';

// 16-bit register that can be accessed as 8-bit or 16-bit
export class Register16 {
  private _value: uint16 = 0;

  get w(): uint16 {
    return this._value & 0xFFFF;
  }

  set w(value: uint16) {
    this._value = value & 0xFFFF;
  }

  get l(): uint8 {
    return this._value & 0xFF;
  }

  set l(value: uint8) {
    this._value = (this._value & 0xFF00) | (value & 0xFF);
  }

  get h(): uint8 {
    return (this._value >> 8) & 0xFF;
  }

  set h(value: uint8) {
    this._value = (this._value & 0x00FF) | ((value & 0xFF) << 8);
  }
}

// 24-bit register
export class Register24 {
  private _value: uint32 = 0;

  get d(): uint32 {
    return this._value & 0xFFFFFF;
  }

  set d(value: uint32) {
    this._value = value & 0xFFFFFF;
  }

  get w(): uint16 {
    return this._value & 0xFFFF;
  }

  set w(value: uint16) {
    this._value = (this._value & 0xFF0000) | (value & 0xFFFF);
  }

  get l(): uint8 {
    return this._value & 0xFF;
  }

  set l(value: uint8) {
    this._value = (this._value & 0xFFFF00) | (value & 0xFF);
  }

  get h(): uint8 {
    return (this._value >> 8) & 0xFF;
  }

  set h(value: uint8) {
    this._value = (this._value & 0xFF00FF) | ((value & 0xFF) << 8);
  }

  get b(): uint8 {
    return (this._value >> 16) & 0xFF;
  }

  set b(value: uint8) {
    this._value = (this._value & 0x00FFFF) | ((value & 0xFF) << 16);
  }
}

// Processor status flags
export class StatusFlags {
  c: boolean = false;  // Carry
  z: boolean = false;  // Zero
  i: boolean = false;  // Interrupt disable
  d: boolean = false;  // Decimal mode
  x: boolean = false;  // Index register mode (1 = 8-bit, 0 = 16-bit)
  m: boolean = false;  // Accumulator mode (1 = 8-bit, 0 = 16-bit)
  v: boolean = false;  // Overflow
  n: boolean = false;  // Negative

  toByte(): uint8 {
    return (this.c ? 0x01 : 0) |
           (this.z ? 0x02 : 0) |
           (this.i ? 0x04 : 0) |
           (this.d ? 0x08 : 0) |
           (this.x ? 0x10 : 0) |
           (this.m ? 0x20 : 0) |
           (this.v ? 0x40 : 0) |
           (this.n ? 0x80 : 0);
  }

  fromByte(value: uint8): void {
    this.c = !!(value & 0x01);
    this.z = !!(value & 0x02);
    this.i = !!(value & 0x04);
    this.d = !!(value & 0x08);
    this.x = !!(value & 0x10);
    this.m = !!(value & 0x20);
    this.v = !!(value & 0x40);
    this.n = !!(value & 0x80);
  }
}

// CPU Registers
export class Registers {
  pc = new Register24();  // Program Counter
  a = new Register16();   // Accumulator
  x = new Register16();   // X Index
  y = new Register16();   // Y Index
  z = new Register16();   // Zero register (unused in most code)
  s = new Register16();   // Stack Pointer
  d = new Register16();   // Direct Page
  b: uint8 = 0;           // Data Bank
  p = new StatusFlags();  // Processor Status

  e: boolean = false;     // Emulation mode
  irq: boolean = false;   // IRQ pin
  wai: boolean = false;   // WAI state
  stp: boolean = false;   // STP state

  vector: uint16 = 0;     // Interrupt vector
  mar: uint32 = 0;        // Memory Address Register
  mdr: uint8 = 0;         // Memory Data Register
}

// Abstract WDC65816 CPU core
export abstract class WDC65816 {
  r = new Registers();

  // Abstract methods that must be implemented by subclasses
  abstract idle(): void;
  abstract read(addr: uint32): uint8;
  abstract write(addr: uint32, data: uint8): void;
  abstract lastCycle(): void;
  abstract interruptPending(): boolean;
  abstract synchronizing(): boolean;

  // Virtual methods with default implementations
  idleBranch(): void {}
  idleJump(): void {}
  readDisassembler(addr: uint32): uint8 { return 0; }

  // IRQ line control
  setIRQ(line: boolean): void {
    this.r.irq = line;
  }

  getIRQ(): boolean {
    return this.r.irq;
  }

  // Power on/reset
  power(reset: boolean = false): void {
    this.r.pc.d = 0;
    this.r.a.w = 0;
    this.r.x.w = 0;
    this.r.y.w = 0;
    this.r.z.w = 0;
    this.r.s.w = 0;
    this.r.d.w = 0;
    this.r.b = 0;
    this.r.p.c = false;
    this.r.p.z = false;
    this.r.p.i = true;
    this.r.p.d = false;
    this.r.p.x = true;
    this.r.p.m = true;
    this.r.p.v = false;
    this.r.p.n = false;
    this.r.e = true;
    this.r.irq = false;
    this.r.wai = false;
    this.r.stp = false;
  }

  // Memory access helpers
  fetch(): uint8 {
    const data = this.read(this.r.pc.d);
    this.r.pc.d = (this.r.pc.d + 1) & 0xFFFFFF;
    return data;
  }

  pull(): uint8 {
    this.r.s.w = (this.r.s.w + 1) & 0xFFFF;
    if (this.r.e) this.r.s.h = 0x01;
    return this.read(this.r.s.w);
  }

  push(data: uint8): void {
    this.write(this.r.s.w, data);
    this.r.s.w = (this.r.s.w - 1) & 0xFFFF;
    if (this.r.e) this.r.s.h = 0x01;
  }

  // ALU Operations - 8-bit versions
  algorithmADC8(data: uint8): uint8 {
    let result: number;

    if (!this.r.p.d) {
      result = this.r.a.l + data + (this.r.p.c ? 1 : 0);
    } else {
      result = (this.r.a.l & 0x0f) + (data & 0x0f) + (this.r.p.c ? 1 : 0);
      if (result > 0x09) result += 0x06;
      this.r.p.c = result > 0x0f;
      result = (this.r.a.l & 0xf0) + (data & 0xf0) + (this.r.p.c ? 0x10 : 0) + (result & 0x0f);
    }

    this.r.p.v = !!(~(this.r.a.l ^ data) & (this.r.a.l ^ result) & 0x80);
    if (this.r.p.d && result > 0x9f) result += 0x60;
    this.r.p.c = result > 0xff;
    this.r.p.z = (result & 0xff) === 0;
    this.r.p.n = !!(result & 0x80);

    this.r.a.l = result & 0xff;
    return this.r.a.l;
  }

  algorithmAND8(data: uint8): uint8 {
    this.r.a.l &= data;
    this.r.p.z = this.r.a.l === 0;
    this.r.p.n = !!(this.r.a.l & 0x80);
    return this.r.a.l;
  }

  algorithmASL8(data: uint8): uint8 {
    this.r.p.c = !!(data & 0x80);
    data = (data << 1) & 0xff;
    this.r.p.z = data === 0;
    this.r.p.n = !!(data & 0x80);
    return data;
  }

  algorithmCMP8(data: uint8): uint8 {
    const result = this.r.a.l - data;
    this.r.p.c = result >= 0;
    this.r.p.z = (result & 0xff) === 0;
    this.r.p.n = !!(result & 0x80);
    return result & 0xff;
  }

  algorithmDEC8(data: uint8): uint8 {
    data = (data - 1) & 0xff;
    this.r.p.z = data === 0;
    this.r.p.n = !!(data & 0x80);
    return data;
  }

  algorithmEOR8(data: uint8): uint8 {
    this.r.a.l ^= data;
    this.r.p.z = this.r.a.l === 0;
    this.r.p.n = !!(this.r.a.l & 0x80);
    return this.r.a.l;
  }

  algorithmINC8(data: uint8): uint8 {
    data = (data + 1) & 0xff;
    this.r.p.z = data === 0;
    this.r.p.n = !!(data & 0x80);
    return data;
  }

  algorithmLDA8(data: uint8): uint8 {
    this.r.a.l = data;
    this.r.p.z = this.r.a.l === 0;
    this.r.p.n = !!(this.r.a.l & 0x80);
    return this.r.a.l;
  }

  algorithmLSR8(data: uint8): uint8 {
    this.r.p.c = !!(data & 0x01);
    data >>= 1;
    this.r.p.z = data === 0;
    this.r.p.n = false;
    return data;
  }

  algorithmORA8(data: uint8): uint8 {
    this.r.a.l |= data;
    this.r.p.z = this.r.a.l === 0;
    this.r.p.n = !!(this.r.a.l & 0x80);
    return this.r.a.l;
  }

  algorithmROL8(data: uint8): uint8 {
    const carry = this.r.p.c ? 1 : 0;
    this.r.p.c = !!(data & 0x80);
    data = ((data << 1) | carry) & 0xff;
    this.r.p.z = data === 0;
    this.r.p.n = !!(data & 0x80);
    return data;
  }

  algorithmROR8(data: uint8): uint8 {
    const carry = this.r.p.c ? 0x80 : 0;
    this.r.p.c = !!(data & 0x01);
    data = (data >> 1) | carry;
    this.r.p.z = data === 0;
    this.r.p.n = !!(data & 0x80);
    return data;
  }

  algorithmSBC8(data: uint8): uint8 {
    return this.algorithmADC8((~data) & 0xff);
  }

  // Main instruction execution (simplified - would need full opcode table)
  instruction(): void {
    const opcode = this.fetch();
    this.executeOpcode(opcode);
  }

  // Simplified opcode execution - would need all 256 opcodes implemented
  protected executeOpcode(opcode: uint8): void {
    // This is a stub - full implementation would have switch/case for all 256 opcodes
    // For now, just NOP
    this.idle();
  }

  // Interrupt handling
  interrupt(): void {
    this.read(this.r.pc.d);
    this.idle();
    this.push(this.r.pc.b);
    this.push(this.r.pc.h);
    this.push(this.r.pc.l);
    this.push(this.r.e ? this.r.p.toByte() & ~0x10 : this.r.p.toByte());
    this.r.p.i = true;
    this.r.p.d = false;
    this.r.pc.l = this.read(this.r.vector + 0);
    this.r.pc.h = this.read(this.r.vector + 1);
    this.r.pc.b = 0x00;
    this.idleJump();
  }
}
