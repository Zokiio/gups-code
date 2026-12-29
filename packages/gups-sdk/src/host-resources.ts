import type { GupsClient } from "./client-core";
import type { HostResourcesSnapshot } from "./generated/protocol";

export async function hostResources(client: GupsClient, options?: { signal?: AbortSignal }): Promise<HostResourcesSnapshot> {
  const reply = await client.call({ type: "host_resources" }, options?.signal);
  if (reply.type !== "host_resources") throw new Error("Expected host resources reply");
  return reply.resources;
}
