import { system } from './sfc/system';
import { WebPlatform } from './ui/web-platform';
import { setPlatform } from './emulator/platform';

class Emulator {
  platform: WebPlatform;
  running: boolean = false;
  animationFrameId: number = 0;

  constructor(canvasId: string) {
    const canvas = document.getElementById(canvasId) as HTMLCanvasElement;
    if (!canvas) {
      throw new Error(`Canvas element '${canvasId}' not found`);
    }

    this.platform = new WebPlatform(canvas);
    setPlatform(this.platform);
  }

  async loadROM(romData: Uint8Array): Promise<boolean> {
    const success = system.load(romData);
    if (success) {
      console.log('ROM loaded successfully');
      await this.platform.initAudio();
    }
    return success;
  }

  start(): void {
    if (this.running) return;

    this.running = true;
    this.run();
  }

  stop(): void {
    this.running = false;
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
  }

  private run(): void {
    if (!this.running) return;

    // Run one frame
    system.run();

    // Schedule next frame
    this.animationFrameId = requestAnimationFrame(() => this.run());
  }

  saveState(): string {
    const state = system.serialize();
    return JSON.stringify(state);
  }

  loadState(stateJson: string): void {
    const state = JSON.parse(stateJson);
    system.unserialize(state);
  }
}

// Initialize emulator when DOM is ready
let emulator: Emulator | null = null;

window.addEventListener('DOMContentLoaded', () => {
  emulator = new Emulator('emulator-canvas');

  // Set up file input for ROM loading
  const romInput = document.getElementById('rom-input') as HTMLInputElement;
  if (romInput) {
    romInput.addEventListener('change', async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      const arrayBuffer = await file.arrayBuffer();
      const romData = new Uint8Array(arrayBuffer);

      const success = await emulator!.loadROM(romData);
      if (success) {
        emulator!.start();
      } else {
        alert('Failed to load ROM');
      }
    });
  }

  // Set up control buttons
  const startBtn = document.getElementById('start-btn');
  const stopBtn = document.getElementById('stop-btn');
  const saveBtn = document.getElementById('save-btn');
  const loadBtn = document.getElementById('load-btn');

  if (startBtn) {
    startBtn.addEventListener('click', () => emulator?.start());
  }

  if (stopBtn) {
    stopBtn.addEventListener('click', () => emulator?.stop());
  }

  if (saveBtn) {
    saveBtn.addEventListener('click', () => {
      if (!emulator) return;
      const state = emulator.saveState();
      const blob = new Blob([state], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'save-state.json';
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  if (loadBtn) {
    loadBtn.addEventListener('click', () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json';
      input.onchange = async (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (!file || !emulator) return;
        const text = await file.text();
        emulator.loadState(text);
      };
      input.click();
    });
  }

  console.log('bsnes-ts emulator initialized');
  console.log('Load a .sfc or .smc ROM file to start');
});

// Export for debugging
(window as any).emulator = emulator;
(window as any).system = system;
