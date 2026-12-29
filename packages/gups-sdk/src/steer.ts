import type { GupsClient } from "./client-core";
import type { Command, CommandEnvelope, FileContexts, WorkspaceCall } from "./generated/protocol";

export type SteerEnvelope = CommandEnvelope & { command: Extract<Command, { type: "steer" }> };
export type SteerContextEnvelope = SteerEnvelope & { command: { context: FileContexts } };

/** Submit a steer to the observed run and session. The client checks context negotiation. */
export const steer = (client: GupsClient, command: SteerEnvelope) =>
  client.call({ type: "submit", command });

/** Reconcile an uncertain contextual steer using the original command and payload. */
export async function steerContextReceipt(client: GupsClient, command: SteerContextEnvelope) {
  const reply = await client.call({ type: "tr", e: [command.id, command.command] });
  if (reply.type !== "receipt") throw new Error("Expected steer receipt");
  return reply.receipt;
}

/** Read the original capture on a steer message, including after gupd restarts. */
export async function messageFileContext(
  client: GupsClient,
  query: Omit<Extract<WorkspaceCall, { type: "message_file_context" }>, "type">,
) {
  const reply = await client.call({ type: "workspace", call: { type: "message_file_context", ...query } });
  if (reply.type !== "workspace" || reply.reply.type !== "message_file_context") {
    throw new Error("Expected saved message context");
  }
  return reply.reply.result ?? null;
}
