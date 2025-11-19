import { uint } from '@/emulator/types';

// Simplified scheduler for TypeScript - uses generators instead of coroutines
export enum SchedulerMode {
  Run,
  Synchronize
}

export enum SchedulerEvent {
  Frame,
  Synchronized,
  Desynchronized
}

export class Scheduler {
  mode: SchedulerMode = SchedulerMode.Run;
  event: SchedulerEvent = SchedulerEvent.Frame;
  active: Thread | null = null;
  desynchronized: boolean = false;

  enter(thread: Thread): void {
    this.active = thread;
  }

  leave(event: SchedulerEvent): void {
    this.event = event;
  }

  resume(thread: Thread): void {
    if (this.mode === SchedulerMode.Synchronize) {
      this.desynchronized = true;
    }
    this.active = thread;
  }

  synchronizing(): boolean {
    return this.mode === SchedulerMode.Synchronize;
  }

  synchronize(): void {
    if (this.mode === SchedulerMode.Synchronize) {
      if (this.desynchronized) {
        this.desynchronized = false;
        this.leave(SchedulerEvent.Desynchronized);
      } else {
        this.leave(SchedulerEvent.Synchronized);
      }
    }
  }

  desync(): void {
    this.desynchronized = true;
  }
}

export class Thread {
  frequency: uint = 0;
  clock: number = 0;

  create(frequency: uint): void {
    this.frequency = frequency;
    this.clock = 0;
  }

  serialize(): any {
    return {
      frequency: this.frequency,
      clock: this.clock
    };
  }

  unserialize(data: any): void {
    this.frequency = data.frequency;
    this.clock = data.clock;
  }
}

// Global scheduler instance
export const scheduler = new Scheduler();
