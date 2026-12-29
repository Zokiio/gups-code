import type { GupsClient } from "./client-core";
import type { ProjectGroup } from "./generated/protocol";

export async function projectGroups(client: GupsClient, options?: { signal?: AbortSignal }): Promise<ProjectGroup[]> {
  const reply = await client.call({ type: "project_groups" }, options?.signal);
  if (reply.type !== "project_groups") throw new Error("Expected project groups reply");
  return reply.groups;
}
