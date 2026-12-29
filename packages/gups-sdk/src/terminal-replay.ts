import type { GupsClient } from "./client-core";
import type { Call, TerminalActivity, TerminalInfo, TerminalItem } from "./generated/protocol";

export type TerminalUpdate = TerminalItem | { type: "activity"; activity: TerminalActivity };
type ThreadTerminalOpen = Omit<Extract<Call, { type: "terminal_open_thread" }>, "type">;

/** Open or reuse a slot. The daemon resolves the thread's current checkout. */
export async function openThreadTerminal(client: GupsClient, input: ThreadTerminalOpen): Promise<TerminalInfo> {
  const reply = await client.call({ ...input, type: "terminal_open_thread" });
  if (reply.type !== "terminal_opened") throw new Error("Expected a terminal open reply");
  return reply.terminal;
}

export async function listTerminals(client: GupsClient): Promise<TerminalInfo[]> {
  const reply = await client.call({ type: "terminal_list" });
  if (reply.type !== "terminal_list") throw new Error("Expected a terminal list reply");
  return reply.terminals;
}

/**
 * The initial inventory followed by replacement snapshots. Opt in to
 * TERMINAL_INVENTORY_ACTIVITY_FEATURE for process and grid updates.
 */
export async function* watchTerminals(client: GupsClient): AsyncGenerator<TerminalInfo[]> {
  for await (const frame of client.call({ type: "watch_terminals" })) {
    if (frame.frame !== "terminal_list_changed") throw new Error("Expected a terminal inventory update");
    yield frame.body.terminals;
  }
}

/** Pass false explicitly to require retained history, including on mixed-version fleets. */
export async function closeTerminal(client: GupsClient, terminal: TerminalInfo["id"], deleteHistory?: boolean): Promise<void> {
  const reply = await client.call({
    type: "terminal_close", terminal,
    ...(deleteHistory === undefined ? {} : { delete_history: deleteHistory }),
  });
  if (reply.type !== "terminal_done") throw new Error("Expected a terminal close reply");
}

/** Reset the renderer on Replay and detach its PTY writer until the data has been applied. */
export async function* attachTerminal(client: GupsClient, terminal: TerminalInfo["id"]): AsyncGenerator<TerminalUpdate> {
  const stream = client.call({ type: "terminal_attach", terminal });
  for await (const frame of stream) {
    if (frame.frame === "terminal_activity") {
      yield { type: "activity", activity: frame.body.activity };
    } else if (frame.frame === "terminal_item") {
      yield frame.body.item;
      if (frame.body.item.type === "closed") return;
    } else {
      throw new Error("Expected a terminal stream item");
    }
  }
}
