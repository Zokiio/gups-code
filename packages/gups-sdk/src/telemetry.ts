import type { GupsClient, Subscription } from "./client-core";
import type { ProcessSignal, ResourceTelemetryRetryResult, ResourceTelemetrySnapshot } from "./generated/protocol";

export async function resourceTelemetry(client: GupsClient) {
  const reply = await client.call({ type: "resource_telemetry" });
  if (reply.type !== "resource_telemetry") throw new Error("Expected resource telemetry reply");
  return reply.snapshot;
}
export async function resourceTelemetryHistory(client: GupsClient, input: { windowMs: number; bucketMs: number }) {
  const reply = await client.call({ type: "resource_telemetry_history", window_ms: input.windowMs, bucket_ms: input.bucketMs });
  if (reply.type !== "resource_telemetry_history") throw new Error("Expected resource telemetry history reply");
  return reply.history;
}
export async function signalProcess(client: GupsClient, input: { pid: number; startTimeMs: number; signal: ProcessSignal }) {
  const reply = await client.call({
    type: "signal_process",
    pid: input.pid,
    start_time_ms: input.startTimeMs,
    signal: input.signal,
  });
  if (reply.type !== "process_signaled") throw new Error("Expected process signal reply");
  return reply;
}

export async function retryResourceTelemetry(client: GupsClient): Promise<ResourceTelemetryRetryResult> {
  const reply = await client.call({ type: "retry_resource_telemetry" });
  if (reply.type !== "resource_telemetry_retry") throw new Error("Expected resource telemetry retry reply");
  return { accepted: reply.accepted, snapshot: reply.snapshot };
}

export class ResourceTelemetryWatch implements AsyncIterableIterator<ResourceTelemetrySnapshot> {
  constructor(private readonly subscription: Subscription) {}
  [Symbol.asyncIterator]() { return this; }
  async next(): Promise<IteratorResult<ResourceTelemetrySnapshot>> {
    const item = await this.subscription.next();
    if (item.done) return { value: undefined, done: true };
    if (item.value.frame !== "resource_telemetry") { await this.cancel(); throw new Error("Unexpected resource telemetry item"); }
    return { value: item.value.body.snapshot, done: false };
  }
  cancel() { return this.subscription.cancel(); }
  async return(): Promise<IteratorResult<ResourceTelemetrySnapshot>> { await this.cancel(); return { value: undefined, done: true }; }
}
export function watchResourceTelemetry(client: GupsClient): ResourceTelemetryWatch {
  return new ResourceTelemetryWatch(client.stream({ type: "watch_resource_telemetry" }));
}
