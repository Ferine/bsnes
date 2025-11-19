import { Readable, Writable } from '@/emulator/memory';
import { uint, uint8, uint32 } from '@/emulator/types';

export enum CartridgeRegion {
  NTSC,
  PAL
}

export enum CartridgeMapper {
  LoROM,
  HiROM,
  ExHiROM,
  SuperFX,
  SA1
}

export class Cartridge {
  loaded: boolean = false;

  // ROM and RAM
  rom = new Readable();
  ram = new Writable();

  // Cartridge information
  info = {
    title: "",
    mapper: CartridgeMapper.LoROM,
    region: CartridgeRegion.NTSC,
    romSize: 0,
    ramSize: 0,
    hasRAM: false,
    hasBattery: false,
  };

  power(reset: boolean): void {
    // RAM is preserved on reset if battery backed
    if (!reset || !this.info.hasBattery) {
      // Clear RAM
    }
  }

  load(romData: Uint8Array): boolean {
    if (romData.length < 0x8000) {
      console.error("ROM too small");
      return false;
    }

    // Allocate ROM
    this.rom.allocate(romData.length);
    this.rom.load(romData);

    // Parse ROM header
    this.parseHeader(romData);

    // Allocate RAM if needed
    if (this.info.hasRAM && this.info.ramSize > 0) {
      this.ram.allocate(this.info.ramSize, 0xFF);
    }

    this.loaded = true;
    return true;
  }

  private parseHeader(romData: Uint8Array): void {
    // Try LoROM header location first ($7FC0-$7FDF)
    let headerOffset = 0x7FC0;

    // Check for HiROM ($FFC0-$FFDF)
    if (romData.length >= 0x10000) {
      const loromScore = this.scoreHeader(romData, 0x7FC0);
      const hiromScore = this.scoreHeader(romData, 0xFFC0);

      if (hiromScore > loromScore) {
        headerOffset = 0xFFC0;
        this.info.mapper = CartridgeMapper.HiROM;
      } else {
        this.info.mapper = CartridgeMapper.LoROM;
      }
    }

    // Read title (21 bytes at header+0)
    const titleBytes = romData.slice(headerOffset, headerOffset + 21);
    this.info.title = new TextDecoder('ascii').decode(titleBytes).trim();

    // Read mapper and features (byte at header+$15)
    const mapperByte = romData[headerOffset + 0x15];
    const romTypeByte = romData[headerOffset + 0x16];

    // Read ROM size (byte at header+$17)
    const romSizeByte = romData[headerOffset + 0x17];
    this.info.romSize = 1024 << romSizeByte;

    // Read RAM size (byte at header+$18)
    const ramSizeByte = romData[headerOffset + 0x18];
    if (ramSizeByte > 0) {
      this.info.ramSize = 1024 << ramSizeByte;
      this.info.hasRAM = true;
    }

    // Read region (byte at header+$19)
    const regionByte = romData[headerOffset + 0x19];
    this.info.region = regionByte <= 1 || regionByte >= 13 ? CartridgeRegion.NTSC : CartridgeRegion.PAL;

    // Check for battery (bit 1 of ROM type)
    this.info.hasBattery = !!(romTypeByte & 0x02);

    console.log(`Loaded: ${this.info.title}`);
    console.log(`Mapper: ${CartridgeMapper[this.info.mapper]}`);
    console.log(`Region: ${CartridgeRegion[this.info.region]}`);
    console.log(`ROM: ${this.info.romSize / 1024}KB, RAM: ${this.info.ramSize / 1024}KB`);
  }

  private scoreHeader(romData: Uint8Array, offset: uint): uint {
    let score = 0;

    if (offset + 0x20 > romData.length) return 0;

    // Check for valid title characters
    for (let i = 0; i < 21; i++) {
      const c = romData[offset + i];
      if (c >= 0x20 && c <= 0x7E) score++;
    }

    // Check mapper byte
    const mapper = romData[offset + 0x15];
    if (mapper <= 0x03 || (mapper >= 0x20 && mapper <= 0x25)) score += 5;

    // Check ROM/RAM sizes
    const romSize = romData[offset + 0x17];
    const ramSize = romData[offset + 0x18];
    if (romSize >= 7 && romSize <= 13) score += 5;
    if (ramSize <= 8) score += 3;

    // Check checksum complement
    const checksum = (romData[offset + 0x1C] | (romData[offset + 0x1D] << 8));
    const complement = (romData[offset + 0x1E] | (romData[offset + 0x1F] << 8));
    if ((checksum ^ complement) === 0xFFFF) score += 10;

    return score;
  }

  readROM(address: uint32): uint8 {
    if (!this.loaded) return 0xFF;
    return this.rom.read(address);
  }

  readRAM(address: uint32): uint8 {
    if (!this.loaded || !this.info.hasRAM) return 0xFF;
    return this.ram.read(address);
  }

  writeRAM(address: uint32, data: uint8): void {
    if (!this.loaded || !this.info.hasRAM) return;
    this.ram.write(address, data);
  }

  // LoROM address mapping
  mapLoROM(address: uint32): uint32 {
    const bank = (address >> 16) & 0xFF;
    const addr = address & 0xFFFF;

    // ROM is mapped to $8000-$FFFF in banks $00-$7D and $80-$FF
    if (addr >= 0x8000) {
      const romBank = bank & 0x7F;
      return (romBank * 0x8000) + (addr - 0x8000);
    }

    return 0xFFFFFF; // Invalid
  }

  // HiROM address mapping
  mapHiROM(address: uint32): uint32 {
    const bank = (address >> 16) & 0xFF;
    const addr = address & 0xFFFF;

    // ROM is mapped linearly to banks $C0-$FF
    if (bank >= 0xC0) {
      return ((bank - 0xC0) * 0x10000) + addr;
    }

    // Also mapped to $00-$3F:8000-$FFFF and $80-$BF:8000-$FFFF
    if ((bank <= 0x3F || (bank >= 0x80 && bank <= 0xBF)) && addr >= 0x8000) {
      return ((bank & 0x3F) * 0x10000) + addr;
    }

    return 0xFFFFFF; // Invalid
  }
}

export const cartridge = new Cartridge();
