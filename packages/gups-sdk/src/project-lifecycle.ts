import { PROJECT_LIFECYCLE_FEATURE } from "./generated/version";
import type { Command, CommandEnvelope, Receipt } from "./generated/protocol";
import type { GupsClient } from "./client-core";
export const projectLifecycleFeature = PROJECT_LIFECYCLE_FEATURE;
export type UpdateProjectInput = Omit<Extract<Command, { type: "update_project" }>, "type">;
export type DeleteProjectInput = Omit<Extract<Command, { type: "delete_project" }>, "type">;
export type AdoptProjectFolderInput = Omit<Extract<Command, { type: "adopt_project_folder" }>, "type">;
async function submit(client: GupsClient, id: CommandEnvelope["id"], command: Command): Promise<Receipt> {
  const reply = await client.call({ type: "submit", command: { id, command } });
  if (reply.type !== "submitted") throw new Error("Expected project command receipt");
  return reply.receipt;
}
/** Never replay automatically after a lost reply. Read the original command receipt. */
export function updateProject(client: GupsClient, id: CommandEnvelope["id"], input: UpdateProjectInput): Promise<Receipt> {
  return submit(client, id, { type: "update_project", ...input });
}
/**
 * The receipt arrives before terminal cleanup settles when this connection negotiated
 * `deleteTerminalTeardown` and can read conversations; read that outcome by the same ID.
 * Otherwise it follows the cleanup attempt.
 */
export function deleteProject(client: GupsClient, id: CommandEnvelope["id"], input: DeleteProjectInput): Promise<Receipt> {
  return submit(client, id, { type: "delete_project", ...input });
}
/** Adopt a project whose root already equals this thread's current working directory. */
export function adoptProjectFolder(client: GupsClient, id: CommandEnvelope["id"], input: AdoptProjectFolderInput): Promise<Receipt> {
  return submit(client, id, { type: "adopt_project_folder", ...input });
}
