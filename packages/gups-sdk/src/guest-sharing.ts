import type { GupsClient } from "./client-core";
import type { Call, GuestShare, GuestSharePreview, RelayState, Reply } from "./generated/protocol";

type Preview = Omit<Extract<Call, { type: "guest_share_preview" }>, "type">;
type Link = Omit<Extract<Call, { type: "guest_share_link" }>, "type">;

/** The messages a guest would get, filtered by the daemon as it filters them for the guest.
 * Pass `before` for older ones. Needs `threads.share`. */
export async function readGuestSharePreview(client: GupsClient, request: Preview, signal?: AbortSignal): Promise<GuestSharePreview> {
  const reply = await client.call({ type: "guest_share_preview", ...request }, signal);
  if (reply.type !== "guest_share_preview") throw new Error("Expected a guest share preview");
  return reply.preview;
}

/** The one-time link of a new share. The daemon gives it out once and keeps no copy, so after any
 * failure make a new share instead of asking again. Keep it out of logs and storage. Pass
 * `guest_relay` if the way the host was shown is `shared`, once `GUEST_RELAY_CHOICE_FEATURE` is
 * negotiated. A daemon without it picks the way itself, so look at `by`. */
export async function readGuestShareLink(
  client: GupsClient, request: Link,
): Promise<Pick<Extract<Reply, { type: "guest_share_link" }>, "url" | "by">> {
  const reply = await client.call({ type: "guest_share_link", ...request });
  if (reply.type !== "guest_share_link") throw new Error("Expected a guest share link");
  return { url: reply.url, by: reply.by };
}

/** Publishes every current share of the environment, then all of them again after each change.
 * Intermediate states may be skipped. Aborting resolves and cancels the watch. */
export async function watchGuestShares(
  client: GupsClient,
  signal: AbortSignal,
  publish: (shares: GuestShare[]) => void,
): Promise<void> {
  if (signal.aborted) return;
  const watch = client.call({ type: "watch_guest_shares" });
  const abort = () => { void watch.cancel().catch(() => {}); };
  signal.addEventListener("abort", abort, { once: true });
  // A synchronous transport can abort while sending the watch request.
  if (signal.aborted) abort();
  try {
    for (;;) {
      const item = await watch.next();
      if (item.done || signal.aborted) return;
      if (item.value.frame !== "guest_shares") throw new Error("Expected guest shares");
      publish(item.value.body.shares);
    }
  } finally {
    signal.removeEventListener("abort", abort);
    if (signal.aborted) await watch.cancel().catch(() => {});
    else await watch.cancel();
  }
}

/** The relay the daemon connects out to. Needs `access.read`. */
export async function readRelayState(client: GupsClient): Promise<RelayState> {
  const reply = await client.call({ type: "relay_state" });
  if (reply.type !== "relay_state") throw new Error("Expected the relay state");
  return reply.state;
}

/** Connects the daemon to `ADDRESS#KEY`, or to no relay with `null`. The key may be left out for
 * the relay used last. After a lost reply, read the state. Needs `access.manage`. */
export async function setRelay(client: GupsClient, relay: string | null): Promise<RelayState> {
  const reply = await client.call({ type: "set_relay", relay });
  if (reply.type !== "relay_state") throw new Error("Expected the relay state");
  return reply.state;
}

/** Whether guest links may go through the relay that needs no setup, while nothing else leads to
 * the daemon. Off cuts off the guests who came through it. Needs `access.manage`. */
export async function setGuestRelay(client: GupsClient, on: boolean): Promise<RelayState> {
  const reply = await client.call({ type: "set_guest_relay", on });
  if (reply.type !== "relay_state") throw new Error("Expected the relay state");
  return reply.state;
}
