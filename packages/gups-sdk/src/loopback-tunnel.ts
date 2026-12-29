import { LOOPBACK_TUNNEL_FEATURE, LOOPBACK_TUNNEL_HANDSHAKE_BYTES, LOOPBACK_TUNNEL_MINOR, PROTOCOL_MAJOR } from "./generated/version";
import { RemoteError, type GupsClient, type StreamItem } from "./client-core";
import { decodeTunnelResponse, safeNumbers } from "./decode";
import type {
  Call, LoopbackTunnelState, PortForwardLease, PortForwardLeaseUpdate, TunnelRefusal, TunnelRequest,
} from "./generated/protocol";

type LeaseId = PortForwardLease["lease"];
type TunnelInput<K extends Call["type"]> = Omit<Extract<Call, { type: K }>, "type">;

async function watch<T>(
  client: GupsClient,
  call: Extract<Call, { type: "watch_loopback_tunnel" | "watch_port_forward_leases" }>,
  signal: AbortSignal,
  publish: (value: T) => void,
  read: (item: StreamItem) => T,
): Promise<void> {
  if (signal.aborted) return;
  const subscription = client.call(call);
  const abort = () => { void subscription.cancel().catch(() => {}); };
  signal.addEventListener("abort", abort, { once: true });
  if (signal.aborted) abort();
  try {
    for await (const item of subscription) {
      if (signal.aborted) return;
      publish(read(item));
    }
  } finally {
    signal.removeEventListener("abort", abort);
    if (signal.aborted) await subscription.cancel().catch(() => {});
    else await subscription.cancel();
  }
}

export const loopbackTunnel = {
  async state(client: GupsClient): Promise<LoopbackTunnelState> {
    const reply = await client.call({ type: "loopback_tunnel_state" });
    if (reply.type !== "loopback_tunnel_state") throw new Error("Expected loopback tunnel state");
    return reply.state;
  },
  /** A stale observation returns the current state. Read it before another explicit write. */
  async set(client: GupsClient, input: TunnelInput<"set_loopback_tunnel">) {
    const reply = await client.call({ ...input, type: "set_loopback_tunnel" });
    if (reply.type !== "loopback_tunnel_state" && reply.type !== "loopback_tunnel_stale_revision") {
      throw new Error("Expected loopback tunnel switch reply");
    }
    return reply;
  },
  watch(client: GupsClient, signal: AbortSignal, publish: (value: LoopbackTunnelState) => void) {
    return watch(client, { type: "watch_loopback_tunnel" }, signal, publish, item => {
      if (item.frame !== "loopback_tunnel_state") throw new Error("Expected loopback tunnel state");
      return item.body.state;
    });
  },
};

export const portForwards = {
  async open(client: GupsClient, input: TunnelInput<"port_forward_open">) {
    const reply = await client.call({ ...input, type: "port_forward_open" });
    if (reply.type !== "port_forward_lease" && reply.type !== "port_forward_refused") {
      throw new Error("Expected port forward lease or refusal");
    }
    return reply;
  },
  async close(client: GupsClient, lease: LeaseId): Promise<void> {
    const reply = await client.call({ type: "port_forward_close", lease });
    if (reply.type !== "port_forward_closed") throw new Error("Expected port forward close reply");
  },
  async probe(client: GupsClient, input: TunnelInput<"port_forward_probe">) {
    const reply = await client.call({ ...input, type: "port_forward_probe" });
    if (reply.type !== "port_forward_probe" && reply.type !== "port_forward_refused") {
      throw new Error("Expected port forward probe outcome or refusal");
    }
    return reply;
  },
  watch(client: GupsClient, signal: AbortSignal, publish: (value: PortForwardLeaseUpdate) => void) {
    return watch(client, { type: "watch_port_forward_leases" }, signal, publish, item => {
      if (item.frame !== "port_forward_lease_update") throw new Error("Expected port forward lease update");
      return item.body.update;
    });
  },
};

export class TunnelRefusedError extends Error {
  constructor(readonly reason: TunnelRefusal) { super(`Loopback tunnel refused: ${reason}`); }
}

/** A fresh device-authenticated, pinned TLS stream on the control connection's current route. */
export interface TunnelByteStream {
  /** Reject on early EOF. Leave bytes beyond size available for subsequent reads. */
  readExactly(size: number): Promise<Uint8Array>;
  writeAll(bytes: Uint8Array): Promise<void>;
  /** Close the connection and interrupt any pending I/O. */
  close(): Promise<void>;
}

/** Performs just the tunnel handshake. On success, subsequent bytes on the stream are raw TCP data. */
export async function openTunnelStream<S extends TunnelByteStream>(
  client: GupsClient,
  stream: S,
  input: { lease: LeaseId; port?: number },
): Promise<S> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    if (!client.loopbackTunnelNegotiated()) {
      throw new RemoteError({
        code: "invalid", message: "Loopback tunnel feature required on this connection",
        missing_feature: { feature: LOOPBACK_TUNNEL_FEATURE, required_minor: LOOPBACK_TUNNEL_MINOR },
      });
    }
    const { environment, store_epoch } = client.welcome;
    const request: TunnelRequest = {
      frame: "tunnel_hello",
      body: {
        protocol: { major: PROTOCOL_MAJOR, minor: LOOPBACK_TUNNEL_MINOR },
        lease: input.lease,
        environment,
        store_epoch,
        ...(input.port === undefined ? {} : { port: input.port }),
      },
    };
    safeNumbers(request);
    const payload = new TextEncoder().encode(JSON.stringify(request));
    if (payload.length > LOOPBACK_TUNNEL_HANDSHAKE_BYTES) throw new Error("Tunnel handshake exceeds frame limit");
    const framed = new Uint8Array(4 + payload.length);
    new DataView(framed.buffer).setUint32(0, payload.length);
    framed.set(payload, 4);
    const handshake = async () => {
      await stream.writeAll(framed);
      const header = await stream.readExactly(4);
      const size = new DataView(header.buffer, header.byteOffset, header.byteLength).getUint32(0);
      if (size === 0 || size > LOOPBACK_TUNNEL_HANDSHAKE_BYTES) throw new Error("Invalid tunnel handshake length");
      const bytes = await stream.readExactly(size);
      const raw: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
      const reply = decodeTunnelResponse(raw);
      if (reply.frame === "tunnel_refused") throw new TunnelRefusedError(reply.body.reason);
      if (reply.body.environment !== environment || reply.body.store_epoch !== store_epoch) {
        throw new Error("Tunnel identity changed");
      }
      return stream;
    };
    const deadline = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("Tunnel handshake timed out")), 10_000);
    });
    return await Promise.race([handshake(), deadline]);
  } catch (error) {
    await stream.close().catch(() => {});
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
