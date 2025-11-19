// Basic types for the emulator
export type uint = number;
export type uint8 = number;
export type uint16 = number;
export type uint32 = number;
export type int = number;
export type int8 = number;
export type int16 = number;
export type int32 = number;
export type int64 = number;

// Emulator constants
export const EmulatorInfo = {
  Name: "bsnes-ts",
  Version: "1.0.0",
  Copyright: "bsnes-ts team",
  License: "GPLv3 or later",
  Website: "https://github.com/bsnes-ts/bsnes-ts/",
  SerializerVersion: "1.0.0"
};

// Constants for NTSC/PAL colorburst frequencies
export const Colorburst = {
  NTSC: (315.0 / 88.0) * 1_000_000.0,
  PAL: 283.75 * 15_625.0 + 25.0
};

// File modes
export enum FileMode {
  Read,
  Write
}
