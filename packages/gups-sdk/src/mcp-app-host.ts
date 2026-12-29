import { MCP_APPS_HOST_FEATURE, MCP_APPS_HOST_MINOR } from "./generated/version";
import type { GupsClient } from "./client-core";
import type { McpAppHost, McpAppHostDocument, McpAppHostProperty, McpResultAvailability } from "./generated/protocol";
import { mcpAppFeatures } from "./helpers";

export const mcpAppHostFeature = MCP_APPS_HOST_FEATURE;
export const mcpAppHostMinor = MCP_APPS_HOST_MINOR;
/** Opt into these to declare a frame host and receive captured documents. */
export const mcpAppHostFeatures = [...mcpAppFeatures, mcpAppHostFeature];

/** The only version gupd accepts. Every property is this build's own claim about its host. */
export const qualifiedMcpAppHost = {
  version: 1,
  opaque_origin: true,
  sandbox_exact: true,
  isolated_asset_origin: true,
  enforces_document_csp: true,
  permissions_from_declaration: true,
  source_window_checked: true,
  navigation_invalidates: true,
  per_document_generation: true,
  activation_gated_links: true,
  consent_for_unsafe_calls: true,
  no_host_ipc_in_frame: true,
} as const satisfies Required<McpAppHost>;

/** Declare once per connection; a reconnect declares again. `missing` names what was refused. */
export async function declareMcpAppHost(client: GupsClient, host: McpAppHost = qualifiedMcpAppHost): Promise<{ accepted: true } | { accepted: false; missing: McpAppHostProperty[] }> {
  const reply = await client.call({ type: "mcp_app_host_declare", host });
  if (reply.type === "mcp_app_host_declared" && reply.accepted) return { accepted: true };
  if (reply.type === "mcp_app_host_unqualified") return { accepted: false, missing: reply.missing };
  throw new Error("Expected app host declaration");
}

/**
 * Each call is a new open with a new generation; the previous generation's pending calls stop counting.
 * A declared host passes the URL prefix it serves this open's assets under, such as
 * `gups-mcp-app://gups-mcp-app.localhost/<token>/`; gupd refuses a missing or malformed one with
 * `mcp_app_refusal: "invalid_asset_base"` and names it, path included, in the returned CSP.
 */
export async function openMcpAppDocument(client: GupsClient, source: string, assetBase?: string): Promise<McpResultAvailability> {
  const reply = await client.call({ type: "mcp_app_document", source, ...(assetBase === undefined ? {} : { asset_base: assetBase }) });
  if (reply.type !== "mcp_app_document") throw new Error("Expected app document");
  return reply.document;
}

/** The opened document, or undefined for every other state. */
export function mcpAppHostDocument(delivery: McpResultAvailability): McpAppHostDocument | undefined {
  return delivery.state === "ready" ? delivery.document ?? undefined : undefined;
}
