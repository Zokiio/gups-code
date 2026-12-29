import type { GupsClient } from "./client-core";
import type { ActivationKey, ActivationState, ApiError, Capability, CompositionStatus, ExtensionCall, ExtensionReply, Manifest, PackageDigest, UseRefusal } from "./generated/protocol";

/**
 * `gups_plugin_api::obligations::Lifecycle`: what a caller observes of one provided capability,
 * the same for a bundled UI plugin and a daemon package. Generations compare by equality only.
 */
export type Lifecycle =
  | { state: "disabled" }
  | { state: "starting" }
  | { state: "ready"; generation: ActivationKey }
  | { state: "dependency_unavailable" }
  | { state: "failed"; reason: string }
  | { state: "held" };

/** Projects a package's activation; a package that is not installed is `disabled`. */
export function lifecycle(activation: ActivationState | undefined): Lifecycle {
  switch (activation?.state) {
    case undefined:
    case "disabled": return { state: "disabled" };
    case "starting": return { state: "starting" };
    case "ready": return { state: "ready", generation: activation.generation };
    case "dependency_unavailable": return { state: "dependency_unavailable" };
    case "failed": return { state: "failed", reason: activation.reason };
    case "waiting_for_reconciliation":
    case "cleanup_unknown": return { state: "held" };
  }
}

/** The lifecycle of the installed package providing `capability`, from one `status` read. */
export function capabilityLifecycle(status: CompositionStatus, capability: Capability): Lifecycle & { package?: PackageDigest } {
  const installed = status.packages.find(p => p.manifest.provides.includes(capability));
  return installed ? { ...lifecycle(installed.activation), package: installed.digest } : { state: "disabled" };
}

/**
 * Why a refused extension use was refused, or null when the error is not a use refusal. A call
 * the peer did not negotiate is `not_negotiated`. Never retry a use under the generation it named.
 */
export function useRefusal(error: ApiError): UseRefusal | null {
  if (error.missing_feature) return "not_negotiated";
  return error.extension_refusal ?? null;
}

/** One application extension call. Refusals reject with `RemoteError`; read them with {@link useRefusal}. */
export async function extension(client: GupsClient, call: ExtensionCall): Promise<ExtensionReply> {
  const reply = await client.call({ type: "extension", call });
  if (reply.type !== "extension") throw new Error("Expected extension reply");
  return reply.reply;
}

/** Every compiled package with its manifest; needs EXTENSIONS_CATALOGUE_FEATURE. */
export async function bundledPackages(client: GupsClient): Promise<{ package: PackageDigest; manifest: Manifest }[]> {
  const reply = await extension(client, { operation: "bundled" });
  if (reply.type !== "bundled") throw new Error("Expected bundled packages");
  return reply.packages;
}

/** The composition: installed packages, their desired state and activation. */
export async function compositionStatus(client: GupsClient): Promise<CompositionStatus> {
  const reply = await extension(client, { operation: "status" });
  if (reply.type !== "status") throw new Error("Expected composition status");
  return reply.status;
}
