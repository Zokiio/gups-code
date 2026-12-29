import type { GupsClient } from "./client-core";
import { serverSettingsNamespace } from "./documents";
import type { WorktreeLocation } from "./generated/protocol";

/** The namespace and key of T3's `worktreesDirectory` setting, which the daemon reads. */
export const WORKTREE_LOCATION_SETTING = { namespace: serverSettingsNamespace, key: "worktreesDirectory" } as const;
/** The saved worktree location and where it puts the next worktree, checked on disk. */
export async function readWorktreeLocation(client: GupsClient): Promise<WorktreeLocation> {
  const reply = await client.call({ type: "worktree_location" });
  if (reply.type !== "worktree_location") throw new Error("Expected worktree location reply");
  return reply.location;
}
