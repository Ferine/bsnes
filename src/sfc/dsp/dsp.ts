import { uint8, int8, int16 } from '@/emulator/types';

// Sony S-DSP digital signal processor (simplified)
export class DSP {
  // 128 DSP registers
  registers = new Uint8Array(128);

  // Voice state (8 voices)
  voices: Voice[] = [];

  // Output buffer
  outputLeft: number = 0;
  outputRight: number = 0;

  constructor() {
    for (let i = 0; i < 8; i++) {
      this.voices.push(new Voice());
    }
  }

  power(reset: boolean): void {
    this.registers.fill(0);
    for (const voice of this.voices) {
      voice.reset();
    }
    this.outputLeft = 0;
    this.outputRight = 0;
  }

  read(address: uint8): uint8 {
    return this.registers[address & 0x7F];
  }

  write(address: uint8, data: uint8): void {
    this.registers[address & 0x7F] = data;
  }

  // Main DSP processing - generates audio samples
  sample(smpRam: Uint8Array): void {
    this.outputLeft = 0;
    this.outputRight = 0;

    // Process each voice (simplified)
    for (let i = 0; i < 8; i++) {
      const voice = this.voices[i];
      const baseReg = i * 16;

      // Voice enable
      const kon = this.registers[0x4C]; // Key On
      const kof = this.registers[0x5C]; // Key Off

      if (kon & (1 << i)) {
        voice.enabled = true;
      }
      if (kof & (1 << i)) {
        voice.enabled = false;
      }

      if (!voice.enabled) continue;

      // Get voice parameters
      const volumeLeft = this.registers[baseReg + 0];
      const volumeRight = this.registers[baseReg + 1];

      // Simplified: just output silence for now
      // Real implementation would decode BRR samples and apply ADSR envelope
    }

    // Master volume
    const masterVolL = this.registers[0x0C] as int8;
    const masterVolR = this.registers[0x1C] as int8;

    this.outputLeft = (this.outputLeft * masterVolL) / 128;
    this.outputRight = (this.outputRight * masterVolR) / 128;
  }

  // Get stereo output sample
  getSample(): [number, number] {
    return [this.outputLeft, this.outputRight];
  }
}

class Voice {
  enabled: boolean = false;
  pitch: number = 0;
  position: number = 0;
  envelope: number = 0;

  reset(): void {
    this.enabled = false;
    this.pitch = 0;
    this.position = 0;
    this.envelope = 0;
  }
}

export const dsp = new DSP();
