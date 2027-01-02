import { ConnectionFatalError, RemoteError, type GupsClient } from "./client-core";
import type { ApiError, GuestShareDecision, GuestShareOperation, GuestShareRequest } from "./generated/protocol";

export type GuestShareSubmission =
  | { state: "recorded"; request: GuestShareRequest; decision: GuestShareDecision }
  | { state: "refused"; request: GuestShareRequest; error: ApiError }
  | { state: "uncertain"; request: GuestShareRequest; error: string };

const lower = <T>(value: T): T => (typeof value === "string" ? value.toLowerCase() as T : value);

function snapshot(input: GuestShareRequest): GuestShareRequest {
  const request = structuredClone(input);
  for (const key of ["command", "environment", "epoch", "thread", "id"] as const) request[key] = lower(request[key]);
  const { operation } = request;
  if (operation.type === "share") {
    const { expected, terms } = operation;
    operation.project = lower(operation.project);
    if (expected) expected.current = lower(expected.current);
    if (terms.from) terms.from = lower(terms.from);
    if (terms.through) terms.through.message = lower(terms.through.message);
    Object.freeze(expected);
    Object.freeze(terms.through);
    Object.freeze(terms);
  } else if (operation.type === "answer") {
    operation.message = lower(operation.message);
    if (operation.queue != null) operation.queue = lower(operation.queue);
    else delete operation.queue;
  }
  Object.freeze(operation);
  return Object.freeze(request);
}

const decisions: Record<GuestShareOperation["type"], readonly GuestShareDecision[]> = {
  share: ["created", "changed"],
  stop: ["stopped", "not_current"],
  approve: ["approved", "not_current"],
  deny: ["denied", "not_current"],
  answer: ["answered", "not_current"],
};

function sameOperation(a: GuestShareOperation, b: GuestShareOperation): boolean {
  if (a.type === "share") {
    return b.type === "share" && a.project === b.project
      && a.expected.current === b.expected.current && a.expected.issued === b.expected.issued
      && (a.terms.from ?? null) === (b.terms.from ?? null) && a.terms.hours === b.terms.hours
      && a.terms.title === b.terms.title && a.terms.live === b.terms.live && a.terms.messages === b.terms.messages
      && a.terms.through?.message === b.terms.through?.message && a.terms.through?.revision === b.terms.through?.revision;
  }
  if (a.type === "answer") {
    return b.type === "answer" && a.message === b.message && a.accepted === b.accepted
      && (a.queue ?? null) === (b.queue ?? null);
  }
  return a.type === b.type;
}

function matches(request: GuestShareRequest, answered: GuestShareRequest, decision: GuestShareDecision | null): boolean {
  return request.command === answered.command && request.id === answered.id && request.thread === answered.thread
    && request.environment === answered.environment && request.epoch === answered.epoch
    && sameOperation(request.operation, answered.operation)
    && (decision === null || decisions[request.operation.type].includes(decision));
}

/** Supply stable command and row IDs before the first send. Only a receipt can resolve an uncertain change. */
export async function submitGuestShareChange(client: GupsClient, input: GuestShareRequest): Promise<GuestShareSubmission> {
  const request = snapshot(input);
  try {
    const reply = await client.call({ type: "guest_share_change", request });
    if (reply.type !== "guest_share_change" || reply.decision === null || !matches(request, reply.request, reply.decision)) {
      throw new Error("Unexpected guest share decision");
    }
    return { state: "recorded", request, decision: reply.decision };
  } catch (error) {
    if (error instanceof RemoteError && !(error instanceof ConnectionFatalError)
      && !["outcome_unknown", "internal", "protocol"].includes(error.detail.code)) {
      return { state: "refused", request, error: error.detail };
    }
    return { state: "uncertain", request, error: error instanceof Error ? error.message : String(error) };
  }
}

/** A missing receipt is unresolved. A lookup never submits, even on a restored home. */
export async function readGuestShareReceipt(client: GupsClient, input: GuestShareRequest): Promise<GuestShareDecision | null> {
  const request = snapshot(input);
  const reply = await client.call({ type: "guest_share_receipt", request });
  if (reply.type !== "guest_share_receipt" || !matches(request, reply.request, reply.decision)) {
    throw new Error("Unexpected guest share receipt");
  }
  return reply.decision;
}
