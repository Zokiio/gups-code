import type { Command, CommandEnvelope, Receipt } from "./generated/protocol";
import type { GupsClient } from "./client-core";

export type MoveThreadWorkspaceInput = Omit<Extract<Command, { type: "move_thread_workspace" }>, "type">;

/**
 * Moves a conversation to `destination` at its observed revision (`conversations.workspace_move.v1`).
 * Refused unsent unless negotiated; the daemon also needs `projects.lifecycle.v1`, whose
 * outcomes the receipt carries. A refusal is a receipted `project_lifecycle_refused`
 * outcome. The next turn opens a new provider session in the new folder; history stays.
 * Never replay automatically after a lost reply: read the receipt by the same ID.
 */
export async function moveThreadWorkspace(
  client: GupsClient,
  id: CommandEnvelope["id"],
  input: MoveThreadWorkspaceInput,
): Promise<Receipt> {
  const reply = await client.call({ type: "submit", command: { id, command: { type: "move_thread_workspace", ...input } } });
  if (reply.type !== "submitted") throw new Error("Expected a workspace move receipt");
  return reply.receipt;
}
