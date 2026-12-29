import type { GupsClient } from "./client-core";
import type { Call, GuestShareStatus } from "./generated/protocol";

type Request = Omit<Extract<Call, { type: "guest_share_status" }>, "type">;

// Rust echoes hyphenated lowercase UUIDs. Never normalize a reply.
export function canonicalGuestId(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(value);
}

const maxIssued = "9223372036854775807";
export function validIssued(value: string): boolean {
  return typeof value === "string" && /^(0|[1-9][0-9]{0,18})$/.test(value) && (value.length < maxIssued.length || value <= maxIssued);
}

/** An owner snapshot. The current ID can be stopped even when its share is unavailable. */
export async function readGuestShareStatus(client: GupsClient, request: Request): Promise<GuestShareStatus> {
  const exact = request.exact?.toLowerCase() ?? null;
  const reply = await client.call({
    type: "guest_share_status", exact,
    environment: request.environment.toLowerCase(), epoch: request.epoch.toLowerCase(),
    project: request.project.toLowerCase(), thread: request.thread.toLowerCase(),
  });
  if (reply.type !== "guest_share_status") throw new Error("Expected guest share status");
  const status = reply.status;
  if (status.state === "changed" ? exact == null
    : status.current === undefined || !validIssued(status.issued)
      || (status.current !== null && (!canonicalGuestId(status.current.id) || status.issued === "0"))
      || (exact != null && status.current?.id !== exact)) {
    throw new Error("Invalid guest share observation");
  }
  return status;
}
