import { SOURCE_CONTROL_ACCOUNTS_FEATURE } from "./generated/version";
import type { GupsClient } from "./client-core";
import type {
  Call,
  Reply,
  SourceControlPublishRepositoryRequest,
  SourceControlPublishRepositoryResult,
  SourceControlRepositoryInfo,
  SourceControlRepositoryLookupRequest,
  SourceControlSavedSettings,
} from "./generated/protocol";

export const sourceControlAccountsFeature = SOURCE_CONTROL_ACCOUNTS_FEATURE;
type SaveToken = Omit<Extract<Call, { type: "source_control_save_token" }>, "type">;
type RemoveToken = Omit<Extract<Call, { type: "source_control_remove_token" }>, "type">;
type NativeAction = Omit<Extract<Call, { type: "source_control_native_action" }>, "type">;
export type SourceControlAccountMetadata = Extract<Reply, { type: "source_control_token_saved" }>["account"];

export async function listSourceControlAccounts(client: GupsClient): Promise<SourceControlSavedSettings> {
  const reply = await client.call({ type: "source_control_accounts" });
  if (reply.type !== "source_control_accounts") throw new Error("Expected source control accounts");
  return reply.settings;
}
export async function listNativeSourceControlAccounts(client: GupsClient): Promise<SourceControlAccountMetadata[]> {
  const reply = await client.call({ type: "source_control_native_accounts" });
  if (reply.type !== "source_control_native_accounts") throw new Error("Expected native source control accounts");
  return reply.accounts;
}
/** Write-only entry. The returned account contains metadata, never the token. Never retry automatically. */
export async function saveSourceControlToken(client: GupsClient, request: SaveToken): Promise<SourceControlAccountMetadata> {
  const reply = await client.call({ type: "source_control_save_token", ...request });
  if (reply.type !== "source_control_token_saved") throw new Error("Expected saved source control token metadata");
  return reply.account;
}
export async function removeSourceControlToken(client: GupsClient, request: RemoveToken): Promise<void> {
  const reply = await client.call({ type: "source_control_remove_token", ...request });
  if (reply.type !== "source_control_token_removed") throw new Error("Expected source control token removal");
}
/** A native CLI login cannot hand a token to Gups. The typed refusal opens saved-token entry for this account. */
export async function requireSavedSourceControlToken(client: GupsClient, request: NativeAction): Promise<never> {
  await client.call({ type: "source_control_native_action", ...request });
  throw new Error("Expected a native token refusal");
}

/** Rescan a saved credential without returning it or requiring the user to re-enter it. */
export async function refreshSourceControlAccount(client: GupsClient, request: Omit<Extract<Call, { type: "source_control_refresh_account" }>, "type">): Promise<SourceControlAccountMetadata> {
  const reply = await client.call({ type: "source_control_refresh_account", ...request });
  if (reply.type !== "source_control_token_saved") throw new Error("Expected refreshed source control account metadata");
  return reply.account;
}

/** Updates the public email field without re-entering the private Bitbucket API token. */
export async function setBitbucketEmail(client: GupsClient, email: string): Promise<SourceControlSavedSettings> {
  const reply = await client.call({ type: "source_control_set_bitbucket_email", email });
  if (reply.type !== "source_control_accounts") throw new Error("Expected source control settings");
  return reply.settings;
}

/**
 * A repository's clone URLs on GitHub, Bitbucket or GitCafe (`source-control.repositories.v1`).
 * Refused unsent unless negotiated. A refusal carries `source_control_refusal`.
 */
export async function sourceControlLookupRepository(
  client: GupsClient,
  request: SourceControlRepositoryLookupRequest,
): Promise<SourceControlRepositoryInfo> {
  const reply = await client.call({ type: "source_control_lookup_repository", request });
  if (reply.type !== "source_control_repository") throw new Error("Expected a source control repository");
  return reply.repository;
}

/**
 * Creates the repository on its host, adds it as a remote of `cwd` and pushes the current branch;
 * an empty repository gets `remote_added`. Never replay after a lost reply: look the repository
 * up first, since the host may already hold it.
 */
export async function sourceControlPublishRepository(
  client: GupsClient,
  request: SourceControlPublishRepositoryRequest,
): Promise<SourceControlPublishRepositoryResult> {
  const reply = await client.call({ type: "source_control_publish_repository", request });
  if (reply.type !== "source_control_repository_published") throw new Error("Expected a published source control repository");
  return reply.result;
}
