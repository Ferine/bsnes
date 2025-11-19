import { Platform } from '@/emulator/platform';
import { uint, uint16, int16 } from '@/emulator/types';

export class WebPlatform extends Platform {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  imageData: ImageData;
  audioContext: AudioContext | null = null;
  audioBuffer: Float32Array[] = [];
  audioSampleRate: number = 48000;

  // Input state
  keyState: Map<string, boolean> = new Map();

  constructor(canvas: HTMLCanvasElement) {
    super();
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false })!;

    // Set canvas size
    this.canvas.width = 512;
    this.canvas.height = 480;

    // Create image data buffer
    this.imageData = this.ctx.createImageData(512, 480);

    // Set up keyboard input
    this.setupInput();
  }

  setupInput(): void {
    window.addEventListener('keydown', (e) => {
      this.keyState.set(e.code, true);
      e.preventDefault();
    });

    window.addEventListener('keyup', (e) => {
      this.keyState.set(e.code, false);
      e.preventDefault();
    });
  }

  async initAudio(): Promise<void> {
    if (!this.audioContext) {
      this.audioContext = new AudioContext({ sampleRate: this.audioSampleRate });
      await this.audioContext.resume();
    }
  }

  videoFrame(data: Uint16Array, pitch: uint, width: uint, height: uint, scale: uint): void {
    // Convert RGB555 to RGBA
    const pixels = this.imageData.data;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const srcIndex = y * (pitch / 2) + x;
        const dstIndex = (y * 512 + x) * 4;

        const rgb555 = data[srcIndex];

        // Extract RGB555 components
        const r = ((rgb555 >> 0) & 0x1F) << 3;
        const g = ((rgb555 >> 5) & 0x1F) << 3;
        const b = ((rgb555 >> 10) & 0x1F) << 3;

        // Write RGBA
        pixels[dstIndex + 0] = r | (r >> 5);
        pixels[dstIndex + 1] = g | (g >> 5);
        pixels[dstIndex + 2] = b | (b >> 5);
        pixels[dstIndex + 3] = 255;
      }
    }

    // Draw to canvas
    this.ctx.putImageData(this.imageData, 0, 0, 0, 0, width, height);
  }

  audioFrame(samples: Float64Array, channels: uint): void {
    if (!this.audioContext) return;

    // Buffer audio samples for playback
    const leftSamples = new Float32Array(samples.length / 2);
    const rightSamples = new Float32Array(samples.length / 2);

    for (let i = 0; i < samples.length / 2; i++) {
      leftSamples[i] = samples[i * 2];
      rightSamples[i] = samples[i * 2 + 1];
    }

    this.audioBuffer.push(leftSamples, rightSamples);

    // Play audio when we have enough buffered
    if (this.audioBuffer.length >= 4) {
      this.playAudio();
    }
  }

  private playAudio(): void {
    if (!this.audioContext || this.audioBuffer.length < 2) return;

    const leftSamples = this.audioBuffer.shift()!;
    const rightSamples = this.audioBuffer.shift()!;

    const audioBuffer = this.audioContext.createBuffer(
      2,
      leftSamples.length,
      this.audioSampleRate
    );

    const leftChannel = audioBuffer.getChannelData(0);
    const rightChannel = audioBuffer.getChannelData(1);
    leftChannel.set(leftSamples);
    rightChannel.set(rightSamples);

    const source = this.audioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(this.audioContext.destination);
    source.start();
  }

  inputPoll(port: uint, device: uint, input: uint): int16 {
    // Map SNES controller buttons to keyboard
    // Port 0 = Player 1, Port 1 = Player 2
    // Input mapping (standard SNES controller):
    // 0=B, 1=Y, 2=Select, 3=Start, 4=Up, 5=Down, 6=Left, 7=Right, 8=A, 9=X, 10=L, 11=R

    if (port === 0) {
      switch (input) {
        case 0: return this.keyState.get('KeyZ') ? 1 : 0; // B
        case 1: return this.keyState.get('KeyA') ? 1 : 0; // Y
        case 2: return this.keyState.get('ShiftRight') ? 1 : 0; // Select
        case 3: return this.keyState.get('Enter') ? 1 : 0; // Start
        case 4: return this.keyState.get('ArrowUp') ? 1 : 0; // Up
        case 5: return this.keyState.get('ArrowDown') ? 1 : 0; // Down
        case 6: return this.keyState.get('ArrowLeft') ? 1 : 0; // Left
        case 7: return this.keyState.get('ArrowRight') ? 1 : 0; // Right
        case 8: return this.keyState.get('KeyX') ? 1 : 0; // A
        case 9: return this.keyState.get('KeyS') ? 1 : 0; // X
        case 10: return this.keyState.get('KeyD') ? 1 : 0; // L
        case 11: return this.keyState.get('KeyC') ? 1 : 0; // R
      }
    }

    return 0;
  }

  notify(text: string): void {
    console.log(`[Emulator] ${text}`);
  }
}
