import { uint, uint8 } from './types';

// Mirror address within a size
export function mirror(address: uint, size: uint): uint {
  if (size === 0) return 0;
  const base = address % size;
  return base;
}

// Round up to next power of 2
export function bitRound(size: uint): uint {
  if (size === 0) return 0;
  size--;
  size |= size >> 1;
  size |= size >> 2;
  size |= size >> 4;
  size |= size >> 8;
  size |= size >> 16;
  return size + 1;
}

// Readable memory base class
export class Readable {
  protected _data: Uint8Array | null = null;
  protected _size: uint = 0;
  protected _mask: uint = 0;

  reset(): void {
    this._data = null;
    this._size = 0;
    this._mask = 0;
  }

  allocate(size: uint, fill: uint8 = 0xff): void {
    if (size === 0) {
      this.reset();
      return;
    }

    this._size = size;
    this._mask = bitRound(this._size) - 1;
    this._data = new Uint8Array(this._mask + 1);
    this._data.fill(fill);
  }

  load(data: Uint8Array): void {
    if (!this._data) return;

    const copySize = Math.min(data.length, this._size);
    this._data.set(data.subarray(0, copySize), 0);

    // Mirror data for addresses beyond size
    for (let address = this._size; address <= this._mask; address++) {
      this._data[address] = this._data[mirror(address, this._size)];
    }
  }

  save(): Uint8Array {
    if (!this._data) return new Uint8Array(0);
    return this._data.subarray(0, this._size);
  }

  get data(): Uint8Array | null {
    return this._data;
  }

  get size(): uint {
    return this._size;
  }

  get mask(): uint {
    return this._mask;
  }

  read(address: uint): uint8 {
    if (!this._data) return 0xff;
    return this._data[address & this._mask];
  }

  write(address: uint, data: uint8): void {
    // Readable memory doesn't write
  }
}

// Writable memory class
export class Writable extends Readable {
  write(address: uint, data: uint8): void {
    if (!this._data) return;
    this._data[address & this._mask] = data;
  }
}
