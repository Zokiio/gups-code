import { QUEUE_ACTIONS_FEATURE, QUEUE_ACTIONS_MINOR } from "./generated/version";
import { GupsClient } from "./client-core";
import type { Command, CommandEnvelope } from "./generated/protocol";

export const queueActionsFeature = QUEUE_ACTIONS_FEATURE;
export const queueActionsMinor = QUEUE_ACTIONS_MINOR;

export type QueueActionEnvelope = CommandEnvelope & { command: Extract<Command, { type: "promote_queued_turn" | "start_queued_turn" | "restart_turn" | "acknowledge_restart_cleanup" }> };

type Action<T extends Command["type"]> = CommandEnvelope & { command: Extract<Command, { type: T }> };

/** Submit once. After a lost reply, read the original receipt with this command ID. */
export const promoteQueuedTurn = (client: GupsClient, command: Action<"promote_queued_turn">) =>
  client.call({ type: "submit", command });
/** Starts the selected item next and releases the other queue holds, like T3 Send now. */
export const startQueuedTurn = (client: GupsClient, command: Action<"start_queued_turn">) =>
  client.call({ type: "submit", command });
/** Stops first. Uncertain Stop or cleanup never admits the new input. Never retry automatically. */
export const restartTurn = (client: GupsClient, command: Action<"restart_turn">) =>
  client.call({ type: "submit", command });
/** Explicitly release one withheld replacement after accepting the observed cleanup risk. */
export const acknowledgeRestartCleanup = (client: GupsClient, command: Action<"acknowledge_restart_cleanup">) =>
  client.call({ type: "submit", command });

/** Reads the durable phase and, if admitted, the normal replacement Send receipt. */
export async function restartOperation(client: GupsClient, thread: string, command: string) {
  const reply = await client.call({ type: "restart_operation", thread, command });
  if (reply.type !== "restart_operation") throw new Error("Expected restart operation");
  return reply.operation;
}

/** Matches the original payload without submitting it again. A changed payload conflicts. */
export async function queueActionReceipt(client: GupsClient, command: QueueActionEnvelope) {
  const reply = await client.call({ type: "queue_action_receipt", command });
  if (reply.type !== "receipt") throw new Error("Expected queue action receipt");
  return reply.receipt;
}
