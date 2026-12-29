import type { GupsClient } from "./client-core";
import type { WorkspaceCall } from "./generated/protocol";

type SetupCall = Extract<WorkspaceCall, { type: "begin_worktree_setup" | "worktree_setup" | "run_worktree_setup_script" | "abort_worktree_setup" }>;
type Request<T extends WorkspaceCall["type"]> = Omit<Extract<WorkspaceCall, { type: T }>, "type">;
type ReadRequest = Request<"worktree_setup">;

async function setupCall(client: GupsClient, call: SetupCall) {
  const reply = await client.call({ type: "workspace", call });
  if (reply.type !== "workspace" || reply.reply.type !== "worktree_setup") {
    throw new Error("Expected worktree setup snapshot");
  }
  return reply.reply.snapshot;
}

/** Allocate the in-memory record before submitting the named fetch and checkout operations. */
export function beginWorktreeSetup(client: GupsClient, request: Request<"begin_worktree_setup">) {
  return setupCall(client, { ...request, type: "begin_worktree_setup" });
}

export function worktreeSetup(client: GupsClient, project: ReadRequest["project"], thread: ReadRequest["thread"]) {
  return setupCall(client, { type: "worktree_setup", project, thread });
}

/** Use the begin reply's sequence to start or skip the project's saved setup script. */
export function runWorktreeSetupScript(client: GupsClient, request: Request<"run_worktree_setup_script">) {
  return setupCall(client, { ...request, type: "run_worktree_setup_script" });
}

/** Record a cancellation or a failure before an operation or Send receipt exists. */
export function abortWorktreeSetup(client: GupsClient, request: Request<"abort_worktree_setup">) {
  return setupCall(client, { ...request, type: "abort_worktree_setup" });
}

/** Repeat the same request with the same command ID to recover a lost receipt. */
export async function retryWorktreeSetup(client: GupsClient, request: Request<"retry_worktree_setup">) {
  const reply = await client.call({ type: "workspace", call: { ...request, type: "retry_worktree_setup" } });
  if (reply.type !== "workspace" || reply.reply.type !== "retry_worktree_setup") {
    throw new Error("Expected worktree setup retry receipt");
  }
  return reply.reply.receipt;
}

export async function cancelWorktreeSetup(client: GupsClient, request: Request<"cancel_worktree_setup">) {
  const reply = await client.call({ type: "workspace", call: { ...request, type: "cancel_worktree_setup" } });
  if (reply.type !== "workspace" || reply.reply.type !== "cancel_worktree_setup") {
    throw new Error("Expected worktree setup cancellation result");
  }
  return reply.reply.result;
}

/**
 * Hand gupd the thread's first turn, exactly as it would be submitted. gupd sends it once the
 * attempt's checkout is ready and the script `run_setup_script` selected succeeded, also after
 * any window's Retry. Until then other Sends on the thread are refused. Repeat the identical
 * call to recover a lost reply; read the outcome as that command's receipt.
 */
export async function holdWorktreeSetupSend(client: GupsClient, request: Request<"hold_worktree_setup_send">) {
  const reply = await client.call({ type: "workspace", call: { ...request, type: "hold_worktree_setup_send" } });
  if (reply.type !== "workspace" || reply.reply.type !== "hold_worktree_setup_send") {
    throw new Error("Expected worktree setup hold result");
  }
  return reply.reply.result;
}

/** A held, interrupted or revoked first turn, for restoring its message when it did not start. */
export async function heldWorktreeTurn(
  client: GupsClient,
  project: Request<"held_worktree_turn">["project"],
  thread: Request<"held_worktree_turn">["thread"],
) {
  const reply = await client.call({ type: "workspace", call: { type: "held_worktree_turn", project, thread } });
  if (reply.type !== "workspace" || reply.reply.type !== "held_worktree_turn") {
    throw new Error("Expected held worktree turn");
  }
  return reply.reply.turn ?? null;
}
