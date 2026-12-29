import { GupsClient } from "./client-core";
import type { Command, CommandEnvelope, ContinueRunRefusal } from "./generated/protocol";

export type ContinueRunEnvelope = CommandEnvelope & { command: Extract<Command, { type: "continue_run" }> };

/**
 * T3 Code's Resume for a stopped, interrupted or usage-limited latest run. Held or blocked turns wait behind the
 * continuation. Existing holds remain until resume_queue. The provider continues natively, or a
 * request that never reached it is sent again. Adds no
 * user message; the new run's `continues` names the observed run. Submit once; after a lost
 * reply read the receipt with {@link continueRunReceipt}, never resubmit with a new ID.
 */
export const continueRun = (client: GupsClient, command: ContinueRunEnvelope) =>
  client.call({ type: "submit", command });

/** Matches the original payload without submitting it again. A changed payload conflicts. */
export async function continueRunReceipt(client: GupsClient, command: ContinueRunEnvelope) {
  const reply = await client.call({ type: "tr", e: [command.id, command.command] });
  if (reply.type !== "receipt") throw new Error("Expected continue run receipt");
  return reply.receipt;
}

/** Upstream's text for each typed refusal; `unsupported` is `ProviderResumeUnsupportedError`'s. */
export const continueRunRefusalText: Record<ContinueRunRefusal, string> = {
  unsupported: "This provider cannot resume without a new message. Send a message to continue.",
  not_resumable: "This run cannot be resumed. Send a message to continue.",
  outcome_unknown: "The last run's outcome is unknown, so it was not resumed. Inspect Activity, then send a message to continue.",
  queue_not_empty: "Messages are waiting in the queue. Resume the queue instead.",
  request_pending: "Answer the pending request before resuming.",
};
