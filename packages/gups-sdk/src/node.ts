import { DEFAULT_MAX_FRAME_BYTES, DEFAULT_MAX_REQUEST_BYTES } from "./generated/version";
import { createConnection, type Socket } from "node:net";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ClientFrame } from "./generated/protocol";
import type { Transport } from "./transport";
import { safeNumbers } from "./codec-lite";

/** A pipe gupd names in `gupd.endpoint`: `\\.\pipe\gups-<user SID>-<128-bit hex>`. */
const DAEMON_PIPE = /^\\\\\.\\pipe\\gups-S-1-\d+(?:-\d+)+-[0-9a-f]{32}$/;
/** gupd's endpoint record is a few hundred bytes; anything larger is not one. */
const MAX_RECORD_BYTES = 4096;

/**
 * Where this machine's daemon in `home` listens: `<home>/gupd.sock` on Unix, and on Windows the
 * named pipe that `<home>\gupd.endpoint` records.
 *
 * Boundary: unlike the shell and the Rust client, Node can't read the pipe server's process
 * token without native code, so this transport doesn't check that the recorded daemon serves
 * the pipe. It relies on the endpoint's secrecy (the home is owner-only) and the pipe's DACL,
 * which admits only this user.
 */
export async function localEndpoint(home: string, platform: NodeJS.Platform = process.platform): Promise<string> {
  if (platform !== "win32") return join(home, "gupd.sock");
  // The home is a path on this machine, whichever platform the record is read for.
  const path = join(home, "gupd.endpoint");
  const bytes = await readFile(path);
  if (bytes.length > MAX_RECORD_BYTES) throw new Error(`${path} is not a gupd endpoint record`);
  let record: unknown;
  try { record = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)); }
  catch { throw new Error(`${path} is not a gupd endpoint record`); }
  const pipe = (record as { pipe?: unknown } | null)?.pipe;
  if (typeof pipe !== "string" || !DAEMON_PIPE.test(pipe)) throw new Error(`${path} names no gupd pipe`);
  return pipe;
}

/** The framed protocol over a local stream: a Unix socket, or a named pipe on Windows. */
export class NodeUnixTransport implements Transport {
  private frames = new Set<(frame: unknown) => void>();
  private closes = new Set<(reason: string) => void>();
  private buffered = Buffer.alloc(0);
  private reason = "Socket closed";
  private constructor(private socket: Socket) {
    socket.on("data", chunk => {
      try {
        const bytes = typeof chunk === "string" ? Buffer.from(chunk, "utf8") : chunk;
        this.buffered = Buffer.concat([this.buffered, bytes]);
        while (this.buffered.length >= 4) {
          const size = this.buffered.readUInt32BE();
          if (!size || size > DEFAULT_MAX_FRAME_BYTES) throw new Error("Invalid frame length");
          if (this.buffered.length < size + 4) break;
          const raw: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(this.buffered.subarray(4, size + 4)));
          safeNumbers(raw);
          this.buffered = this.buffered.subarray(size + 4);
          for (const cb of [...this.frames]) cb(raw);
        }
      } catch (error) { this.reason = String(error); socket.destroy(); }
    });
    socket.on("error", error => { this.reason = error.message; });
    socket.on("close", () => { for (const cb of [...this.closes]) cb(this.buffered.length ? "Truncated frame: " + this.reason : this.reason); });
  }
  /** Connects to a socket path, or to a `\\.\pipe\…` name on Windows. */
  static async open(path: string): Promise<NodeUnixTransport> {
    const socket = createConnection(path);
    const transport = new NodeUnixTransport(socket);
    await new Promise<void>((resolve, reject) => { socket.once("connect", resolve); socket.once("error", reject); });
    return transport;
  }
  /** Connects to this machine's daemon in `home`; see {@link localEndpoint}. */
  static async local(home: string): Promise<NodeUnixTransport> {
    return NodeUnixTransport.open(await localEndpoint(home));
  }
  send(frame: ClientFrame): Promise<void> {
    safeNumbers(frame);
    const body = Buffer.from(JSON.stringify(frame));
    if (body.length > DEFAULT_MAX_REQUEST_BYTES) return Promise.reject(new Error("Request too large"));
    const header = Buffer.alloc(4); header.writeUInt32BE(body.length);
    return new Promise((resolve, reject) => this.socket.write(Buffer.concat([header, body]), error => error ? reject(error) : resolve()));
  }
  onFrame(cb: (frame: unknown) => void) { this.frames.add(cb); return () => { this.frames.delete(cb); }; }
  onClose(cb: (reason: string) => void) { this.closes.add(cb); return () => { this.closes.delete(cb); }; }
  async close() { this.socket.destroy(); }
}

/** The same transport by its platform-neutral name. */
export { NodeUnixTransport as NodeLocalTransport };
