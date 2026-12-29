import type { GupsClient } from "./client-core";
import type { ProviderInstallState } from "./generated/protocol";

/**
 * Each configured provider CLI's install state in provider order. `refresh` probes the CLIs again;
 * otherwise gupd answers with its last probe. `updateChecks` allows gupd's best-effort
 * latest-version lookup (T3's `enableProviderUpdateChecks`). Never installs or updates.
 */
export async function readInstallState(client: GupsClient, request: { refresh?: boolean; updateChecks: boolean }): Promise<ProviderInstallState[]> {
  const reply = await client.call({ type: "provider_install_state", refresh: request.refresh ?? false, update_checks: request.updateChecks });
  if (reply.type !== "provider_install_state") throw new Error("Expected provider install state");
  return reply.providers;
}

/** Project an installed CLI's advisory into T3 Code's ServerProvider shape. */
export function toCompatibilityAdvisory(state: ProviderInstallState) {
  const advisory = state.compatibility_advisory;
  if (advisory == null) return undefined;
  return {
    status: advisory.status,
    message: advisory.message ?? null,
    recommendedVersion: advisory.recommended_version ?? null,
    recommendedRange: advisory.recommended_range ?? null,
  };
}
