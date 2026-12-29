# Gups SDK

Use `@gups/sdk` to connect a TypeScript client to `gupd`.
The package exports TypeScript source directly. Run scripts with `tsx` or bundle them with Vite.
For a first read, try the [catalog example](https://code.gups.ai/docs/sdk/) or the
[watch script](examples/watch.ts).

The client negotiates the wire version and named features when it connects.
[Generated protocol metadata](src/generated/version.ts) supplies the version,
named feature identifiers and shared limits for the full and lightweight clients.
Import the local transport from `@gups/sdk/node` or the desktop bridge from
`@gups/sdk/tauri`. Runtime plugins use public window services or `api.daemon`.
The window import map does not include `@gups/sdk`.

## Try the SDK

Use Node.js 22 or later and pnpm 11. The generated protocol is included.
From a checkout of [Gups Code](https://github.com/Zokiio/gups-code), run

```sh
cd packages/gups-sdk
pnpm install --frozen-lockfile
pnpm check
```

To use the SDK from another TypeScript project, run
`pnpm add /path/to/gups-code/packages/gups-sdk` in that project.
The package version in the public repository identifies the corresponding nightly build.

To watch an existing **scratch** daemon on macOS or Linux, set `GUPS_HOME` to
its home and run this example. The example uses a Unix socket. For Windows use
the [local transport](#connect-and-consume) below.

```sh
pnpm exec tsx examples/watch.ts "${GUPS_HOME:?Set GUPS_HOME to the scratch home}/gupd.sock"
```

## Hub client

`HubClient` is a browser client for the opt-in control plane.
It sends one request per `call`, by default to the page's own origin, and never retries. `HubRefusedError` carries
the hub's own `Failure`. `HubOutcomeUnknownError` means no usable answer arrived, so the
action may have been applied: read `view` before repeating it. Aborting a call stops
waiting for the answer and does not undo the action.

To let a person repeat an action whose outcome is unknown, generate the `id` yourself with
`randomUuid()` and pass it as the third argument of `call`. Sending the same action under the
same `id` returns the hub's first decision and does not act twice. The hub refuses that `id`
with any other action.

`hubSignInMethod` says whether the hub takes personal tokens or
corporate sign-in. For the latter, open the address
from `startHubSignIn` in the same tab, then use `new HubClient(null)`. The hub's HttpOnly
cookie identifies the person, and `endHubSession` ends it.

`HubAdminClient` sends an owner's `Hub.AdminAction` with the same ids, receipts and errors. It
reaches only the hub that served the page: the hub refuses administration from another origin
or an app session. A new member's token is only in the first answer. If that
answer is lost, remove the member and add them again under a new name.

A Gups app on another origin names the hub: `hubSignInMethod(signal, origin)` and
`new HubClient(token, origin)`. These requests use CORS without cookies, so the token is
required and the hub must allow the app's origin. `normalizeHubOrigin` turns a typed address
into that origin and throws a `TypeError` unless it is HTTPS, or HTTP on this machine.

The app gets that token by signing in as a client: `signInHubApp(origin, { secret, installation,
name, kind })`. The `secret` is the person's access token or, on a hub with corporate sign-in, a
one-use code that the hub's sign-in page gets from `createHubAppCode`. Send the secret once and
keep only the returned token. `installation` is a random UUID the app keeps, so that signing in
again stays one client. `endHubAppSession(origin, token)` ends the sign-in and leaves the
person's browser session.

`hubSignInMethod` throws `HubUnreachableError`, a `HubSignInError`, when the browser got no
readable answer. The browser does not say whether the network failed or the hub does not allow
the app's origin.

`HubSignInError` carries the hub's refusal. Any other failure of these three calls means no
usable answer arrived, and its message never contains the code or token. A code may then be
spent, so create a new one instead of sending it again.

## Guest sharing and relay

A client that supports the first three `guest_shares` features can share one thread with one
guest. Negotiate the fourth, `GUEST_RELAY_FEATURE`, as well: without it a machine that has no
address of its own offers no link. With `GUEST_RELAY_CHOICE_FEATURE` a link goes through that
relay only if you say so, which also works while the owner's own relay is away.

1. `readGuestSharePreview` returns the messages a guest would get, where a link would open and
   the `expected` value for the change.
2. `submitGuestShareChange` creates, stops, approves or denies a share, or answers a guest's
   message. A result of `uncertain` means the daemon may have applied it: look it up with
   `readGuestShareReceipt`. The SDK never sends a change twice.
3. `readGuestShareLink` returns the one-time link and how it reaches the machine. The daemon
   gives it out once, so a lost answer needs a new share. Keep the link out of logs and storage.
   With `shared` or `shared_away` it goes through a relay that someone else runs. Tell the person
   so before they create it, because that operator can read and change what the guest sees. Then
   pass `guest_relay: true`: without it no link goes there. Pass it only if
   `GUEST_RELAY_CHOICE_FEATURE` was negotiated. A daemon without it picks the way itself, so look
   at `by` in the answer.
   When the preview's `reach` is `relay_away`, the link opens nowhere until that relay is back. If
   the preview then has `instead`, offer that relay for this one link. Never choose it for them.
4. `watchGuestShares` publishes all current shares after every change.

`GuestClient` is for the page a guest opens. It uses HTTP on the page's own origin instead of the
wire protocol, and imports only types from it. Only `join` uses up the link. `GuestError.reason`
says whether access ended, the link was already used, the machine was busy or away, or the
outcome is unknown. A message can be sent again under the same `id`. `watch` reconnects by
itself, and each connection starts with everything the guest may see.

`readRelayState` and `setRelay` read and change the relay a daemon connects to. `setRelay` takes
`ADDRESS#KEY`, or `null` to turn the relay off. `RelayState.guests` is the relay for guest links,
which needs no setup, and `setGuestRelay` turns it on or off.

## Integer policy

The unchanged JSON wire carries integers as JSON numbers. Every incoming and outgoing value passes a recursive safe-number check. All Rust `u64`, `i64`, `usize`, and wider integers therefore use TypeScript `number` only within the exact range `[-9007199254740991, 9007199254740991]`. Values outside that range close the connection or reject the request, rather than returning rounded application state. Smaller integer widths retain their schema bounds.

This applies uniformly to call IDs, cursor sequences, position ordinals, revisions, timestamps, usage totals, byte counts, terminal offsets, schedule ordinals, and workspace counters. IDs allocated by the client start at one and refuse exhaustion. Store epochs and domain IDs are UUID strings, so they have no integer precision issue.

This is a fail-closed interoperability limit, not full-range u64 support. BigInt cannot pass the fixed Tauri JSON-value bridge. Decimal strings would change the wire contract. Supporting the entire Rust integer range later requires a lossless textual bridge or an explicit protocol change. The SDK never coerces wide integers into strings.

## Connect and consume

In Node.js, connect to a home directory with `NodeLocalTransport.local(home)` (resolves `<home>/gupd.sock` on macOS/Linux or the named pipe in `<home>\gupd.endpoint` on Windows) or directly to a socket/pipe path with `NodeUnixTransport.open(path)`. Always cancel active subscriptions and close the client in `finally`:

```ts
import { GupsClient, watchThread } from "@gups/sdk";
import { NodeLocalTransport } from "@gups/sdk/node";

const transport = await NodeLocalTransport.local(home);
// If handshake fails, GupsClient.connect closes the transport before rejecting.
const client = await GupsClient.connect(transport, {
  client: "gups-script",
  requiredFeatures: [],
  supportedFeatures: [],
});
const subscription = watchThread(client, thread);
try {
  for await (const frame of subscription) {
    if (frame.frame === "item") {
      // frame.body.update contains Reset or Changes, including streamed messages.
    }
  }
} finally {
  await subscription.cancel().catch(() => {});
  await client.close();
}
```

In a Tauri desktop webview, substitute `await TauriTransport.open(home)` (or `await TauriTransport.openWsl()`) from `@gups/sdk/tauri`. See `examples/watch.ts` for a runnable Node example.

The first transmitted frame is Hello. Connect exposes Welcome, throws `HandshakeError` carrying the typed incompatible or refused response, and verifies required features and major version `6`. Requests and incoming frames respect Welcome's byte limits. Unary calls correlate by ID. `call` returns a Subscription for watch and terminal-attach calls, and a promise for unary calls. `stream` explicitly opens a stream. `cancel()` is idempotent and sends the protocol cancel frame once; it does not undo an accepted command. Breaking iteration also cancels. `close()` fails pending calls and closes the underlying transport.

Always retain original command envelopes for receipt reconciliation. A lost mutation reply is uncertain; the SDK never retries it. `sendMessage` requires an explicit SendTurn envelope, including command, message, and run IDs. `stopTurn` requires an explicit Stop envelope with the observed run. Provider policy and durable receipts stay owned by Rust.

The Tauri transport uses `daemon_open({home})` (or `open_wsl`), `daemon_send({connection, frame})`, `daemon_close({connection})`, `daemon://frame`, and `daemon://closed`. It subscribes before opening, filters connection IDs, and unlistens on close. `@gups/sdk/tauri` also exposes SSH profile setup/reconnect helpers (`openTauriProfile`, `saveTauriSshSetup`, `reconnectTauriSshProfile`, `finishTauriSshSetup`) and WSL configuration helpers. `@tauri-apps/api` is a peer dependency. No Tauri or Node runtime import enters the common entry point. `WebSocketTransport` is an interface only.

## Submissions and receipts

`submitEnvelope(client, envelope, { current })` deep-freezes one exact envelope, sends it once, and
returns a `Submitted`: `receipted` (gupd's receipt, accepted or not), `refused` (gupd's error answer
to this call while `current()` still names this connection), or `uncertain` (no answer, or a
connection-wide fatal frame, `ConnectionFatalError`; the command may have been admitted). Nothing
here resends a command. `submissionReceipt(client, envelope, scope)` reads the receipt back. Every
turn variant (`send_turn`, `send`, `send_with_checkpoint`, `send_file_context`, `send_provider_turn`,
`send_content_turn`, `recover_content_goal`), a continuation, a steer with context, `dismiss_question`,
and `answer_question` with `message_turn` go through
gupd's digest-checked `tr`, which needs `turns.receipts.v1` on both peers; without it the read
throws gupd's missing-feature refusal rather than reading by id. Queue actions use
`queue_action_receipt`; anything else is read by id. With `scope` (`storeScope(welcome)` of the
submitting connection), a connection to another environment or store epoch throws
`StoreChangedError` without asking.
`readBackSubmission(submitted, lookup)` settles an uncertain submission with one lookup and leaves
the others alone. `caughtUpWith(receiptCursor, watchCursor)` says when a watch has reached a
receipt; a watch on another store epoch has.

`sendWhileQueueMoves(store, send)` resends the desktop's file turns (`enqueue_file_context`)
and file edits (`edit_queued_context`) after gupd records a queue-revision rejection and the watch
shows a newer revision. Each resend uses a new command ID, up to `MAX_QUEUE_SENDS` sends in total.
An uncertain or refused answer, or a rejection for any other reason, stands. Stable queue
revisions made the desktop's `resume_queue` revision resend obsolete.

`refusedSteer` recognises gupd's typed `steer_unsupported`, the final answer to a steer or a
promotion. `acceptsTurnContext` says whether a restart with attachments or file context would be
admitted before anything stops (a Copilot peer without `providers.copilot.parity.v1`, or a provider
whose `turn_input` says no, would not).

## Document watches

Negotiate `documents.v1` with minor 15 or later before calling `readDocument`,
`writeDocument`, or `watchDocument`.

```ts
import { documentsFeature, serverSettingsNamespace, watchDocument } from "@gups/sdk";

// Include documentsFeature in supportedFeatures when connecting the client.
const controller = new AbortController();
const changes = watchDocument(client, serverSettingsNamespace, {
  signal: controller.signal,
});
for await (const change of changes) {
  // The first change is current state. Later changes follow in revision order.
}
```

`watchDocument` returns a `DocumentWatch`, an async iterator with `cancel()` and
`return()`. It opens the subscription on the first `next()`. Call
`controller.abort()` or `changes.cancel()` to stop a pending read. Cancellation
ends reads normally, discards queued changes, and sends the existing protocol
Cancel once. `cancel()` resolves after sending Cancel, without waiting for the
daemon's End. `return()` and breaking iteration also cancel. Aborting or cancelling
before the first `next()` opens no subscription. The SDK removes the abort listener
when the subscription ends, even if you make no further reads.

Overflow throws `DocumentLaggedError` with the daemon's last reported `revision`.
A missing, repeated, or backwards revision throws `DocumentWatchGapError` with
`namespace`, `expectedRevision`, and `receivedRevision`. Valid queued changes are
delivered before either error. Both errors end only that watch, leaving other
streams and calls open. Open a new watch explicitly to receive current state.
The SDK never retries a document watch or write automatically.

## Core read, watch, and submit helpers

| Helper | Rust call and reply |
| --- | --- |
| `listProjects` | `Call::Projects` / `Reply::Projects` |
| `listThreads` | `Call::Threads` / `Reply::Threads` |
| `history` | `Call::History` / `Reply::History` |
| `watchCatalog`, `watchThread` | `Call::Watch` / `ServerFrame::Item`, `ServerFrame::End` |
| `sendMessage` | `Call::Submit` / `Reply::Submitted`; `Command::SendTurn` |
| `stopTurn` | `Call::Submit` / `Reply::Submitted`; `Command::Stop` |

Projects and threads page with `before`; returned `page.next_before` continues the scan. History yields pages until `next_before` is absent. Watch begins with Reset and continues with Changes. Thread message changes carry incremental provider output.

For a thread timeline that can display a gap, append `DETACHED_PROMPT_FEATURE` to
the existing `supportedFeatures`. Only when `client.detachedPromptNegotiated()`
returns true, add `detach_prompt: true` to that stream's `watch` call. Other
watches on the same connection keep their contiguous windows. On a Reset with
`window.messages_gap_before`, the first message is a detached prompt. Read
`history` before the gap cursor until reaching that prompt, clipping the prompt
and older messages from the result. Use `window.messages_before` independently
to read earlier history. A null top cursor leaves the gap actionable.

There is no separate “send and stream this turn” call: Submit returns a durable receipt, while Watch supplies output. There is no atomic combined projects-and-threads catalog list: use the catalog Snapshot or its watch Reset for a common cursor. There is no wire call to start a daemon; the bridge connects to an existing daemon.

## Settle consents, wire 6.191

Append `SETTLE_CONSENTS_FEATURE` to `supportedFeatures`. A saved `runOnSettle` never runs
by itself: a project's settle script runs only under a consent recorded by an explicit
decision. `writeSettleSettings` writes the server settings with a settle-role intent for
one of its lists. `decideProjectSettle` decides a project's own scope: its stored script's
consent, `detach` or `attach`. `readProjectSettle` returns the effective consent, every
consent in the project's chain (without command text), the current detachment and the
scripts revision. It omits command text, which a fenced consent carries: a fresh client
also reads the server settings document (`DocumentRead`) for the inherited consent's command
before an `attach` or `detach`, or a settings-scope decision. Pass the
`store_epoch` the state was read from. A decision for another (restored) store is refused.
A settle call with a malformed id is refused unsent (`RequestNotSentError`).

A decision ends in exactly one of three ways:

- **Applied:** the operation's own success reply.
- **Refused:** a `refused` settle reply, raised as `SettleRefusedError`. The daemon decided
  and changed nothing. This is definite and never needs a lookup.
- **Unknown:** `SettleOutcomeUnknownError`. The reply was lost, the connection ended, the
  daemon answered `outcome_unknown`, or the reply was not the one this operation expects.
  Read `readSettleGrantOutcome` before deciding again, and never resend on a guess.
  `resolveSettlePendingGrant` does that for a kept `SettlePendingGrant`: `decided` only for
  its own scope in its own store, `store_changed` and `scope_mismatch` to read again, and
  `unrecorded`, which proves nothing.

Admission and capability errors, such as missing rights or a feature that was not
negotiated, are ordinary `RemoteError`s. A request refused before it was sent is a
`RequestNotSentError`. Both are definite.

## Usage pricing, wire 6.27

`readUsagePricing(client, { models, refresh })` reads LiteLLM rates for up to
`USAGE_PRICING_MAX_MODELS` (256) model names, deduplicated. Opt in with
`supportedFeatures: [USAGE_PRICING_FEATURE]`; the SDK does not declare
`providers.pricing.v1` by default and refuses the call with a `missing_feature`
`RemoteError` unless both peers negotiated it at minor 27. Rates come keyed by
`usageRateKey(model)` and a model without a rate is absent.

## Text append transport, introduced in wire 6.10

`GupsClient` declares `content.text_append.v1` by default (alongside `runs.failure-kind.v1`,
`wire.identity_strings.v1`, and `wire.identity_strings.v2`). A daemon uses text append only when
both that feature and minor 10 are negotiated. The Rust client still requests whole items.

A `text_item` carries the Changes cursor and ordered `TextChange` entries. `full`
wraps an ordinary Change. `message_text_append` names the thread and message,
previous and new revisions, a UTF-8 byte offset, and appended text. Only strict
text growth with every other message field unchanged qualifies. First sight,
rewrites, shrinkage, metadata changes, fresh watches, resumes, and Resets use full
items. The daemon caches only the last message per watch; interleaving can also
produce full items. Projection happens after all legacy and permission checks.

The SDK reconstructs ordinary full `item` Changes before subscribers see them.
On a missing base, identity/revision mismatch or incorrect byte offset it discards
that frame, cancels the watch, and opens the same view under a new call ID with
`after: null`. Queued frames from the retired ID are ignored through its End.
The replacement starts with Reset; no command or mutation is replayed. Consumers
must reconcile Reset as usual. Unchanged message objects remain untouched.

## Provider install state, wire 6.36

`readInstallState(client, { refresh?, updateChecks })` sends `provider_install_state`
and returns one `ProviderInstallState` per provider in `ProviderKind::EVERY` order:
Codex, Claude, and GitHub Copilot (Copilot is included when the daemon has Copilot
configured and the connection negotiated `providers.copilot.v1`). The client
must list `INSTALL_STATE_FEATURE` (`providers.install-state.v1`) in `supportedFeatures`;
it is not a default. Optional extensions add `PROVIDER_COMPATIBILITY_FEATURE` (minor 64),
`PROVIDER_MCP_QUALIFICATION_FEATURE` (minor 115), and `INSTALL_STATE_DETAILS_FEATURE`
(minor 170). The call is refused before sending, with a `RemoteError` naming the feature
and minor 36, when the daemon's minor or features lack it. Daemons configured with
provider maintenance advertise it.

Each state has the install (`installed`, `missing`, `disabled`), the resolved
executable, the version `--version` printed, the minimum, pinned and qualified
versions, the sign-in the CLI's own status command reports, and whether a newer
release exists. `refresh: false` returns gupd's last probe. `updateChecks: false`
(or a daemon with `enableProviderUpdateChecks` off, or Copilot without
`providers.copilot.parity.v1`) skips the latest-version lookup, and the update status is
then `unknown`.
