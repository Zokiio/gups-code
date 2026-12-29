import type { GupsClient } from "./client-core";
import type { CommandEnvelope, WorkspaceCall } from "./generated/protocol";

type ProjectId = Extract<WorkspaceCall, { type: "remote_branches" }>["project"];
type OperationId = Extract<WorkspaceCall, { type: "cancel_worktree_creation" }>["operation"];

export type CreateLinkedWorktreeConversation = Omit<Extract<WorkspaceCall, { type: "create_linked_worktree_conversation" }>, "type">;

/** Observe the listed checkout before submitting a non-owning thread creation. */
export async function linkedWorktreeTarget(client: GupsClient, project: ProjectId, target: string) {
  const reply = await client.call({ type: "workspace", call: { type: "linked_worktree_target", project, target } });
  if (reply.type !== "workspace" || reply.reply.type !== "linked_worktree_target") throw new Error("Expected linked worktree target reply");
  return reply.reply.result;
}

/** Use the original command ID to look up the receipt after a lost reply. */
export async function createLinkedWorktreeConversation(client: GupsClient, request: CreateLinkedWorktreeConversation) {
  const reply = await client.call({ type: "workspace", call: { ...request, type: "create_linked_worktree_conversation" } });
  if (reply.type !== "workspace" || reply.reply.type !== "create_linked_worktree_conversation") throw new Error("Expected linked worktree conversation receipt");
  return reply.reply.receipt;
}

/** List locally known remote branches without contacting a remote. */
export async function remoteBranches(client: GupsClient, project: ProjectId) {
  const reply = await client.call({ type: "workspace", call: { type: "remote_branches", project } });
  if (reply.type !== "workspace" || reply.reply.type !== "remote_branches") throw new Error("Expected remote branches reply");
  return reply.reply.result;
}

/** Refresh the tracking ref for one short remote branch name. */
export async function fetchBranch(client: GupsClient, command: CommandEnvelope["id"], operation: OperationId, project: ProjectId, remote: string, branch: string) {
  const reply = await client.call({ type: "submit", command: { id: command, command: { type: "sync_git", operation, project, sync: { type: "fetch_branch", remote, branch } } } });
  if (reply.type !== "submitted") throw new Error("Expected branch fetch receipt");
  return reply.receipt;
}

export async function cancelWorktreeCreation(client: GupsClient, operation: OperationId) {
  const reply = await client.call({ type: "workspace", call: { type: "cancel_worktree_creation", operation } });
  if (reply.type !== "workspace" || reply.reply.type !== "cancel_worktree_creation") throw new Error("Expected worktree cancellation reply");
  return reply.reply.result;
}

/** One stream for the entire project set. Each item carries its project ID. */
export function watchWorkspaceProjects(client: GupsClient, projects: ProjectId[]) {
  return client.call({ type: "workspace", call: { type: "watch_projects", projects } });
}
