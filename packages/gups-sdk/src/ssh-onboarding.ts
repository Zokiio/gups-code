import { SSH_ONBOARDING_INTERACTIONS_FEATURE, SSH_ONBOARDING_INTERACTIONS_MINOR } from "./generated/version";
import { RemoteError, type GupsClient } from "./client-core";
import type { SshEnvironmentTarget, SshPreflightOutcome, SshResolvedTarget, SshHostSuggestion } from "./generated/protocol";

/** Verify a known host, authentication, gupd, and Unix socket forwarding without pairing. */
export function preflightSsh(client: GupsClient, target: SshEnvironmentTarget, signal?: AbortSignal): Promise<SshPreflightOutcome> {
  return client.sshPreflight(target, signal);
}

export async function discoverSshHosts(client: GupsClient): Promise<string[]> {
  const reply = await client.call({ type: "ssh_hosts" });
  if (reply.type !== "ssh_hosts") throw new Error("Expected SSH hosts reply");
  return reply.aliases;
}

export async function discoverSshHostSuggestions(client: GupsClient): Promise<SshHostSuggestion[]> {
  if (!client.sshHostSuggestionsNegotiated()) {
    throw new RemoteError({
      code: "invalid",
      message: `SSH host suggestions require wire minor ${SSH_ONBOARDING_INTERACTIONS_MINOR} and SSH onboarding interactions`,
      missing_feature: {
        feature: SSH_ONBOARDING_INTERACTIONS_FEATURE,
        required_minor: SSH_ONBOARDING_INTERACTIONS_MINOR,
      },
    });
  }
  const reply = await client.call({ type: "ssh_hosts" });
  if (reply.type !== "ssh_hosts" || !reply.hosts) throw new Error("Expected SSH host suggestions");
  return reply.hosts;
}

export async function resolveSshTarget(client: GupsClient, target: string): Promise<SshResolvedTarget> {
  const reply = await client.call({ type: "ssh_resolve_target", target });
  if (reply.type !== "ssh_resolve_target") throw new Error("Expected resolved SSH target");
  return reply.target;
}
