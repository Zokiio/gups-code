import type { GupsClient } from "./client-core";
import type {
  AccessCeiling, AccessGrant, AccessState, CreatedPairingTicket, PairingTicket, PeerLink, PeerLinkProbe, Permission,
  PeerLinkAccess, PeerLinkFailure, PeerLinkPairing, ResourceScope,
} from "./generated/protocol";

/** Publishes the access state, then each later one: every grant and pairing ticket on the
 * environment. Intermediate states may be skipped; the last one is current. Aborting resolves
 * and cancels the watch. Needs `access.read` on a grant without scope limits. */
export async function watchAccess(
  client: GupsClient,
  signal: AbortSignal,
  publish: (state: AccessState) => void,
): Promise<void> {
  if (signal.aborted) return;
  const watch = client.call({ type: "watch_access" });
  const abort = () => { void watch.cancel().catch(() => {}); };
  signal.addEventListener("abort", abort, { once: true });
  // A synchronous transport can abort while sending the watch request.
  if (signal.aborted) abort();
  try {
    for (;;) {
      const item = await watch.next();
      if (item.done || signal.aborted) return;
      if (item.value.frame !== "access_changed") throw new Error("Expected access state");
      publish(item.value.body.state);
    }
  } finally {
    signal.removeEventListener("abort", abort);
    if (signal.aborted) await watch.cancel().catch(() => {});
    else await watch.cancel();
  }
}

/** Mints a one-time pairing ticket. Its secret and `gups://pair` link are shown only in this
 * reply; keep them out of anything persisted. Needs `access.manage`, and `permissions` may not
 * exceed the caller's own. */
export async function createPairingTicket(
  client: GupsClient,
  input: { label: string; permissions: Permission[]; address?: string },
): Promise<CreatedPairingTicket> {
  const reply = await client.call({ type: "create_pairing_ticket", ...input });
  if (reply.type !== "pairing_ticket_created") throw new Error("Expected a created pairing ticket");
  return reply.created;
}

/** Every grant and ticket now. Needs `access.read`. */
export async function readAccessState(client: GupsClient): Promise<AccessState> {
  const reply = await client.call({ type: "access_state" });
  if (reply.type !== "access_state") throw new Error("Expected access state");
  return reply.state;
}

/** Revokes a device grant and its unredeemed tickets; its connections close. `already` when it
 * was revoked before. Needs `access.manage`. */
export async function revokeGrant(client: GupsClient, id: string): Promise<{ grant: AccessGrant; already: boolean }> {
  const reply = await client.call({ type: "revoke_grant", id });
  if (reply.type !== "grant_revoked") throw new Error("Expected a revoked grant");
  return { grant: reply.grant, already: reply.already };
}

/** Revokes an unredeemed pairing ticket. Needs `access.manage`. */
export async function revokePairingTicket(client: GupsClient, id: string): Promise<{ ticket: PairingTicket; already: boolean }> {
  const reply = await client.call({ type: "revoke_pairing_ticket", id });
  if (reply.type !== "pairing_ticket_revoked") throw new Error("Expected a revoked pairing ticket");
  return { ticket: reply.ticket, already: reply.already };
}

/** Mints a one-time ticket another daemon redeems to link to this one. The grant it makes is
 * limited to `scope`, `operations` and `access_ceiling` and ends 30 days after minting. Its
 * secret and `gups://peer` link are shown only in this reply. Needs `access.manage` on a person's
 * device grant without scope limits. */
export async function createPeerLinkTicket(
  client: GupsClient,
  input: {
    label: string;
    permissions: Permission[];
    scope: ResourceScope;
    access_ceiling: AccessCeiling;
    operations?: string[];
    address?: string;
  },
): Promise<CreatedPairingTicket> {
  const reply = await client.call({ type: "create_peer_link_ticket", ...input });
  if (reply.type !== "pairing_ticket_created") throw new Error("Expected a created peer-link ticket");
  return reply.created;
}

export class PeerLinkNotCreatedError extends Error {
  constructor(readonly reason: PeerLinkFailure, message: string) {
    super(message);
    this.name = "PeerLinkNotCreatedError";
  }
}

/** Needs access.manage. After a lost reply, read the links before making another change. */
export async function createPeerLink(
  client: GupsClient,
  input: {
    link?: string;
    code?: string;
    label: string;
    access?: PeerLinkAccess;
    addresses?: readonly string[];
    expected_environment?: string;
    keep_linked?: boolean;
  },
): Promise<{ link: PeerLink; probe: PeerLinkProbe; alreadyLinked: boolean }> {
  const { addresses, ...fields } = input;
  const reply = await client.call({ type: "create_peer_link", ...fields, ...(addresses && { addresses: [...addresses] }) });
  if (reply.type === "peer_link_not_created") throw new PeerLinkNotCreatedError(reply.reason, reply.message);
  if (reply.type !== "peer_link_created") throw new Error("Expected a created peer link");
  return { link: reply.link, probe: reply.probe, alreadyLinked: reply.already_linked ?? false };
}

/** Requests a one-time credential through a full-access link held by this daemon. */
export async function pairPeerLink(
  client: GupsClient,
  input: { environment: string; access: PeerLinkAccess; name: string },
): Promise<PeerLinkPairing> {
  const reply = await client.call({ type: "pair_peer_link", ...input });
  if (reply.type !== "peer_link_paired") throw new Error("Expected a peer link pairing result");
  return reply.pairing;
}

/** This daemon's links to other daemons, removed and expired ones included. Needs `access.read`. */
export async function readPeerLinks(client: GupsClient): Promise<PeerLink[]> {
  const reply = await client.call({ type: "peer_links" });
  if (reply.type !== "peer_links") throw new Error("Expected peer links");
  return reply.links;
}

/** Connects over a link once and checks its pinned key, environment and store epoch. Needs
 * `access.read`. */
export async function probePeerLink(client: GupsClient, id: string): Promise<{ link: PeerLink; probe: PeerLinkProbe }> {
  const reply = await client.call({ type: "probe_peer_link", id });
  if (reply.type !== "peer_link_probed") throw new Error("Expected a probed peer link");
  return { link: reply.link, probe: reply.probe };
}

/** Removes a link on this daemon; it never connects again. `already` when it was removed before.
 * Needs `access.manage`. */
export async function removePeerLink(client: GupsClient, id: string): Promise<{ link: PeerLink; already: boolean }> {
  const reply = await client.call({ type: "remove_peer_link", id });
  if (reply.type !== "peer_link_removed") throw new Error("Expected a removed peer link");
  return { link: reply.link, already: reply.already };
}
