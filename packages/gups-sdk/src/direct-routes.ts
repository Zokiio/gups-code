import type { GupsClient } from "./client-core";
import type { DirectRoute } from "./generated/protocol";

/** `tailnetUnknown` says that the machine's own Tailscale address is missing from the routes. */
export async function directRoutes(client: GupsClient): Promise<{ routes: DirectRoute[]; tailnetUnknown: boolean }> {
  const reply = await client.call({ type: "direct_routes" });
  if (reply.type !== "direct_routes") throw new Error("Expected direct routes reply");
  return { routes: reply.routes, tailnetUnknown: reply.tailnet_unknown ?? false };
}
