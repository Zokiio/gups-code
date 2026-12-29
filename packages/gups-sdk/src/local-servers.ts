import type { GupsClient } from "./client-core";
import type { LocalServer, LocalServerList } from "./generated/protocol";

/**
 * Every server this connection may see, from a scan the daemon runs now. Without the feature
 * the client refuses it with a `RemoteError` naming `workspace.servers.v1` at minor 84.
 */
export async function listLocalServers(client: GupsClient): Promise<LocalServerList> {
  const response = await client.call({ type: "workspace", call: { type: "local_servers" } });
  if (response.type !== "workspace" || response.reply.type !== "local_servers") {
    throw new Error("Expected local servers reply");
  }
  return response.reply.list;
}

/** The servers one thread's terminals and agent started, as T3's `useThreadDiscoveredPorts`. */
export function threadLocalServers(list: LocalServerList, thread: string): LocalServer[] {
  return list.servers.filter(server => server.terminal?.thread === thread || server.agent?.thread === thread);
}
