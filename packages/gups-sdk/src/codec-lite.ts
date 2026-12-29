import type { ClientFrame, ServerFrame } from "./generated/protocol";
import { validateClientFrame, validateServerFrame } from "./generated/codec-lite";

export interface FrameCodec {
  readonly decodeServer: (value: unknown) => ServerFrame;
  readonly checkClient: (value: unknown) => void;
}

/** Refuse JSON numbers whose values JavaScript cannot preserve exactly. */
export function safeNumbers(value: unknown): void {
  if (typeof value === "number" && (!Number.isFinite(value) || (Number.isInteger(value) && !Number.isSafeInteger(value)))) {
    throw new Error("Unsafe JSON number; this connection cannot preserve the Rust integer");
  }
  if (Array.isArray(value)) value.forEach(safeNumbers);
  else if (value && typeof value === "object") Object.values(value).forEach(safeNumbers);
}

/**
 * Generated lightweight structural server-frame decoder for browser bundles.
 * Runs `safeNumbers` and validates protocol frames + stateful stream invariants
 * using code generated from `src/generated/schema.json`, with zero runtime AJV
 * or JSON Schema imports.
 */
export function decodeServerLite(value: unknown): ServerFrame {
  safeNumbers(value);
  const error = validateServerFrame(value);
  if (error !== null) {
    throw new Error(`Invalid server frame: ${error}`);
  }
  return value as ServerFrame;
}

/**
 * Generated lightweight structural client-frame validator for browser bundles.
 * Runs `safeNumbers` and checks frame structure, including UUIDs on settle calls
 * and guarded file operations, without runtime AJV or JSON Schema imports.
 */
export function checkClientLite(value: unknown): asserts value is ClientFrame {
  safeNumbers(value);
  const error = validateClientFrame(value);
  if (error !== null) {
    if (error.startsWith("Invalid settle call")) {
      throw new Error(error);
    }
    throw new Error(`Invalid client frame: ${error}`);
  }
}

export const liteCodec: FrameCodec = {
  decodeServer: decodeServerLite,
  checkClient: checkClientLite,
};
