import {
  DEFAULT_MAX_FRAME_BYTES,
  DEFAULT_MAX_REQUEST_BYTES,
  WS_FRAME_PART_BYTES,
  WS_FRAME_PART_PREFIX,
  WS_PARTS_SUBPROTOCOL,
  WS_SUBPROTOCOL,
} from "./generated/version";
import type { ClientFrame } from "./generated/protocol";
import { safeNumbers } from "./codec-lite";
import type { WebSocketTransport } from "./transport";

const MAX_CLOSE_REASON_BYTES = 123;
const DEFAULT_CONNECT_TIMEOUT_MS = 10_000;

export interface WebSocketLike {
  readonly readyState: number;
  readonly protocol?: string;
  readonly bufferedAmount?: number;
  binaryType: string;
  onopen: ((event: unknown) => void) | null;
  onmessage: ((event: { data: unknown }) => void) | null;
  onerror: ((event: unknown) => void) | null;
  onclose: ((event: { code?: number; reason?: string }) => void) | null;
  send(data: string): void;
  close(code?: number, reason?: string): void;
}

export type WebSocketConstructor = new (url: string, protocols?: string | string[]) => WebSocketLike;

export interface BrowserWebSocketOptions {
  protocols?: string | string[] | undefined;
  /** Offer to receive long frames in parts. A server without support sends them whole. */
  frameParts?: boolean | undefined;
  signal?: AbortSignal | undefined;
  connectTimeoutMs?: number | undefined;
  WebSocketImpl?: WebSocketConstructor | undefined;
}

const WS_OPEN = 1;
const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: true });

function parseWsUrl(raw: string): string {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error(`Invalid WebSocket URL: ${raw}`);
  }
  if (parsed.protocol !== "ws:" && parsed.protocol !== "wss:") {
    throw new Error(`WebSocket URL must use ws: or wss:, got ${parsed.protocol}`);
  }
  if (parsed.hash) {
    throw new Error("WebSocket URL must not contain a fragment");
  }
  return parsed.toString();
}

function truncateCloseReason(reason: string): string {
  if (encoder.encode(reason).byteLength <= MAX_CLOSE_REASON_BYTES) return reason;
  let bytes = 0;
  let end = 0;
  for (const ch of reason) {
    const chBytes = encoder.encode(ch).byteLength;
    if (bytes + chBytes > MAX_CLOSE_REASON_BYTES) break;
    bytes += chBytes;
    end += ch.length;
  }
  return reason.slice(0, end);
}

function decodeSyncPayload(data: unknown): string | Blob {
  if (typeof data === "string") {
    if (data.length > DEFAULT_MAX_FRAME_BYTES || encoder.encode(data).byteLength > DEFAULT_MAX_FRAME_BYTES) {
      throw new Error("WebSocket frame exceeds maximum size");
    }
    return data;
  }
  if (data instanceof ArrayBuffer) {
    if (data.byteLength > DEFAULT_MAX_FRAME_BYTES) throw new Error("WebSocket frame exceeds maximum size");
    return decoder.decode(new Uint8Array(data));
  }
  if (ArrayBuffer.isView(data)) {
    if (data.byteLength > DEFAULT_MAX_FRAME_BYTES) throw new Error("WebSocket frame exceeds maximum size");
    return decoder.decode(new Uint8Array(data.buffer, data.byteOffset, data.byteLength));
  }
  if (typeof Blob !== "undefined" && data instanceof Blob) {
    if (data.size > DEFAULT_MAX_FRAME_BYTES) throw new Error("WebSocket frame exceeds maximum size");
    return data;
  }
  throw new Error("Unsupported WebSocket frame payload");
}

async function decodeBlobPayload(blob: Blob): Promise<string> {
  if (blob.size > DEFAULT_MAX_FRAME_BYTES) throw new Error("WebSocket frame exceeds maximum size");
  const buffer = await blob.arrayBuffer();
  if (buffer.byteLength > DEFAULT_MAX_FRAME_BYTES) throw new Error("WebSocket frame exceeds maximum size");
  return decoder.decode(new Uint8Array(buffer));
}

function offeredProtocols({ protocols, frameParts }: BrowserWebSocketOptions): string | string[] | undefined {
  if (!frameParts) return protocols;
  return [...new Set([WS_PARTS_SUBPROTOCOL, WS_SUBPROTOCOL].concat(protocols ?? []))];
}

function closeReason(event: { code?: number; reason?: string }): string {
  if (event.reason && event.reason.trim()) return event.reason;
  if (typeof event.code === "number" && event.code !== 1000) return `WebSocket closed (${event.code})`;
  return "WebSocket closed";
}

/** Framed JSON protocol over a browser WebSocket (`ws:` / `wss:`). */
export class BrowserWebSocketTransport implements WebSocketTransport {
  private readonly frames = new Set<(frame: unknown) => void>();
  private readonly closes = new Set<(reason: string) => void>();
  private readonly progress = new Set<() => void>();
  private readonly queuedFrames: unknown[] = [];
  private partial = "";
  private partialBytes = 0;
  readonly reportsInboundProgress: boolean;
  private closedReason: string | null = null;
  private draining = false;
  private pendingDecode: Promise<void> | null = null;

  private constructor(
    readonly url: string,
    private readonly socket: WebSocketLike,
  ) {
    this.reportsInboundProgress = socket.protocol === WS_PARTS_SUBPROTOCOL;
    socket.onmessage = (event) => {
      if (this.closedReason !== null) return;
      if (this.pendingDecode === null) {
        try {
          const payload = decodeSyncPayload(event.data);
          if (typeof payload === "string") {
            this.handleDecodedText(payload);
            return;
          }
          this.enqueueAsync(async () => {
            if (this.closedReason !== null) return;
            try {
              const text = await decodeBlobPayload(payload);
              this.handleDecodedText(text);
            } catch (error) {
              this.failProtocol(error);
            }
          });
        } catch (error) {
          this.failProtocol(error);
        }
        return;
      }

      // Preserve strict FIFO ordering while an earlier Blob decode is in flight.
      this.enqueueAsync(async () => {
        if (this.closedReason !== null) return;
        try {
          const payload = decodeSyncPayload(event.data);
          const text = typeof payload === "string" ? payload : await decodeBlobPayload(payload);
          this.handleDecodedText(text);
        } catch (error) {
          this.failProtocol(error);
        }
      });
    };

    socket.onerror = () => {
      this.finishWhenIdle("WebSocket error", true);
    };

    socket.onclose = (event) => {
      this.finishWhenIdle(closeReason(event));
    };
  }

  static open(rawUrl: string, options: BrowserWebSocketOptions = {}): Promise<BrowserWebSocketTransport> {
    let url: string;
    try {
      url = parseWsUrl(rawUrl);
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
    const Ctor = options.WebSocketImpl ?? (globalThis.WebSocket as unknown as WebSocketConstructor | undefined);
    if (!Ctor) {
      return Promise.reject(new Error("WebSocket is not available in this runtime"));
    }
    const timeoutMs = options.connectTimeoutMs ?? DEFAULT_CONNECT_TIMEOUT_MS;
    if (Number.isNaN(timeoutMs) || timeoutMs < 0) {
      return Promise.reject(new RangeError("WebSocket connectTimeoutMs must be a non-negative number"));
    }
    if (options.signal?.aborted) {
      return Promise.reject(new Error("WebSocket connection aborted"));
    }

    return new Promise<BrowserWebSocketTransport>((resolve, reject) => {
      const protocols = offeredProtocols(options);
      const socket = protocols === undefined ? new Ctor(url) : new Ctor(url, protocols);
      socket.binaryType = "arraybuffer";
      let settled = false;

      const timer = Number.isFinite(timeoutMs) && timeoutMs > 0
        ? setTimeout(() => fail(new Error(`WebSocket connect timed out after ${timeoutMs} ms`)), timeoutMs)
        : undefined;

      const cleanup = () => {
        if (timer !== undefined) clearTimeout(timer);
        options.signal?.removeEventListener("abort", onAbort);
      };

      const fail = (error: Error) => {
        if (settled) return;
        settled = true;
        cleanup();
        socket.onopen = null;
        socket.onmessage = null;
        socket.onerror = null;
        socket.onclose = null;
        try {
          socket.close(1000, "connect aborted");
        } catch {
          // Ignore close errors during failed connect.
        }
        reject(error);
      };

      const onAbort = () => fail(new Error("WebSocket connection aborted"));
      options.signal?.addEventListener("abort", onAbort, { once: true });

      socket.onopen = () => {
        if (settled) return;
        settled = true;
        cleanup();
        socket.onopen = null;
        resolve(new BrowserWebSocketTransport(url, socket));
      };

      socket.onerror = () => {
        fail(new Error(`Failed to connect to ${url}`));
      };

      socket.onclose = (event) => {
        fail(new Error(closeReason(event)));
      };
    });
  }

  send(frame: ClientFrame): Promise<void> {
    if (this.closedReason !== null || this.socket.readyState !== WS_OPEN) {
      return Promise.reject(new Error(this.closedReason ?? "WebSocket is not open"));
    }
    try {
      safeNumbers(frame);
      const body = JSON.stringify(frame);
      if (typeof body !== "string") {
        return Promise.reject(new Error("Frame is not JSON-serializable"));
      }
      if (body.length > DEFAULT_MAX_REQUEST_BYTES || encoder.encode(body).byteLength > DEFAULT_MAX_REQUEST_BYTES) {
        return Promise.reject(new Error("Request too large"));
      }
      this.socket.send(body);
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
  }

  onFrame(cb: (frame: unknown) => void): () => void {
    if (this.closedReason !== null) return () => {};
    this.frames.add(cb);
    if (this.queuedFrames.length > 0) {
      this.scheduleDrain();
    }
    return () => {
      this.frames.delete(cb);
    };
  }

  onClose(cb: (reason: string) => void): () => void {
    if (this.closedReason !== null) {
      const reason = this.closedReason;
      let active = true;
      queueMicrotask(() => {
        if (active) cb(reason);
      });
      return () => {
        active = false;
      };
    }
    this.closes.add(cb);
    return () => {
      this.closes.delete(cb);
    };
  }

  onProgress(callback: () => void): () => void {
    if (this.closedReason !== null) return () => {};
    this.progress.add(callback);
    return () => {
      this.progress.delete(callback);
    };
  }

  outboundBufferedBytes(): number {
    return this.socket.bufferedAmount ?? 0;
  }

  close(): Promise<void> {
    this.finish("closed by the client");
    try {
      this.socket.close(1000, "closed by the client");
    } catch {
      // Already closed.
    }
    return Promise.resolve();
  }

  private handleDecodedText(text: string): void {
    if (this.closedReason !== null) return;
    const whole = this.reportsInboundProgress ? this.joinParts(text) : text;
    if (whole === null) {
      for (const cb of [...this.progress]) cb();
      return;
    }
    const parsed: unknown = JSON.parse(whole);
    safeNumbers(parsed);
    this.deliver(parsed);
  }

  /** Returns the complete message, or null while more parts are due. */
  private joinParts(text: string): string | null {
    const more = text.startsWith(WS_FRAME_PART_PREFIX);
    const bytes = encoder.encode(text).byteLength;
    if (bytes > WS_FRAME_PART_BYTES) throw new Error("WebSocket frame part exceeds maximum size");
    if (!more && this.partial === "") return text;
    const part = more ? text.slice(WS_FRAME_PART_PREFIX.length) : text;
    if (part === "") throw new Error("WebSocket frame part is empty");
    this.partialBytes += more ? bytes - WS_FRAME_PART_PREFIX.length : bytes;
    if (this.partialBytes > DEFAULT_MAX_FRAME_BYTES) throw new Error("WebSocket frame exceeds maximum size");
    this.partial += part;
    if (more) return null;
    const whole = this.partial;
    this.clearPartial();
    return whole;
  }

  private clearPartial(): void {
    this.partial = "";
    this.partialBytes = 0;
  }

  private deliver(frame: unknown): void {
    if (this.closedReason !== null) return;
    if (this.frames.size === 0 || this.draining || this.queuedFrames.length > 0) {
      this.queuedFrames.push(frame);
      if (this.frames.size > 0) this.scheduleDrain();
      return;
    }
    for (const cb of [...this.frames]) {
      if (this.closedReason !== null) break;
      if (this.frames.has(cb)) cb(frame);
    }
  }

  private scheduleDrain(): void {
    if (this.draining || this.closedReason !== null) return;
    this.draining = true;
    queueMicrotask(() => {
      try {
        while (this.closedReason === null && this.frames.size > 0 && this.queuedFrames.length > 0) {
          const frame = this.queuedFrames.shift()!;
          for (const cb of [...this.frames]) {
            if (this.closedReason !== null) break;
            if (this.frames.has(cb)) cb(frame);
          }
        }
      } finally {
        this.draining = false;
        if (this.closedReason === null && this.frames.size > 0 && this.queuedFrames.length > 0) {
          this.scheduleDrain();
        }
      }
    });
  }

  private enqueueAsync(task: () => Promise<void>): void {
    const next = (this.pendingDecode ?? Promise.resolve()).then(task);
    this.pendingDecode = next;
    void next.finally(() => {
      if (this.pendingDecode === next) this.pendingDecode = null;
    });
  }

  private finishWhenIdle(reason: string, closeSocket = false): void {
    if (this.closedReason !== null) return;
    const run = () => {
      if (this.closedReason !== null) return;
      if (this.draining) {
        queueMicrotask(run);
        return;
      }
      this.finish(reason);
      if (closeSocket) {
        try {
          this.socket.close();
        } catch {
          // Already closed.
        }
      }
    };
    if (this.pendingDecode !== null) {
      this.enqueueAsync(async () => {
        run();
      });
    } else {
      run();
    }
  }

  private failProtocol(error: unknown): void {
    const reason = error instanceof Error ? error.message : String(error);
    this.finish(reason);
    try {
      // Browser WebSocket.close only permits 1000 or 3000..4999 and <= 123 UTF-8 bytes.
      this.socket.close(3002, truncateCloseReason(reason));
    } catch {
      try {
        this.socket.close();
      } catch {
        // Ignore close errors after protocol failure.
      }
    }
  }

  private finish(reason: string): void {
    if (this.closedReason !== null) return;
    this.closedReason = reason;
    this.queuedFrames.length = 0;
    this.clearPartial();
    this.progress.clear();
    this.socket.onmessage = null;
    this.socket.onerror = null;
    this.socket.onclose = null;
    for (const cb of [...this.closes]) cb(reason);
    this.closes.clear();
    this.frames.clear();
  }
}
