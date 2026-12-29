import type { ProviderDescriptor, RuntimeMode } from "./generated/protocol";

/**
 * The runtime modes a turn of this provider is admitted with, in rank order: T3's
 * `ServerProvider.supportedRuntimeModes`. Undefined when the daemon sent no `modes`
 * (the connection did not negotiate COPILOT_READS_FEATURE).
 */
export function supportedRuntimeModes(provider: ProviderDescriptor): RuntimeMode[] | undefined {
  return provider.modes?.runtime.filter(m => m.refused == null).map(m => m.mode);
}

/**
 * Whether plan interaction is admitted: T3's `ServerProvider.showInteractionModeToggle`.
 * Undefined when the daemon sent no `modes`.
 */
export function showInteractionModeToggle(provider: ProviderDescriptor): boolean | undefined {
  return provider.modes?.interaction.some(m => m.mode === "plan" && m.refused == null);
}
