import { uint, uint16, int16 } from './types';

// Platform abstraction layer
export interface LoadInfo {
  valid: boolean;
  pathID: uint;
  option: string;
}

export abstract class Platform {
  // Get path for a given ID
  path(id: uint): string {
    return "";
  }

  // Load a file/resource
  load(id: uint, name: string, type: string, options: string[] = []): LoadInfo {
    return { valid: false, pathID: 0, option: "" };
  }

  // Video frame callback - receives RGB555 pixel data
  videoFrame(data: Uint16Array, pitch: uint, width: uint, height: uint, scale: uint): void {}

  // Audio frame callback - receives stereo samples
  audioFrame(samples: Float64Array, channels: uint): void {}

  // Input polling
  inputPoll(port: uint, device: uint, input: uint): int16 {
    return 0;
  }

  // Input rumble/haptic feedback
  inputRumble(port: uint, device: uint, input: uint, enable: boolean): void {}

  // Notification
  notify(text: string): void {
    console.log(text);
  }
}

// Global platform instance (to be set by the application)
export let platform: Platform | null = null;

export function setPlatform(p: Platform): void {
  platform = p;
}
