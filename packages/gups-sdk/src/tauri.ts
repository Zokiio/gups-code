import { Channel, invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { isSshState } from "./decode";
import type { ClientFrame, SshPrompt, SshState } from "./generated/protocol";
import type { Transport } from "./transport";
export class TauriTransport implements Transport {
  private frames = new Set<(frame: unknown) => void>();
  private closes = new Set<(reason: string) => void>();
  private unlisten: (() => void)[] = [];
  private connection?: string;
  private queued: { connection: string; frame: unknown }[] = [];
  private closedEvents: { connection: string; reason: string }[] = [];
  static open(home: string): Promise<TauriTransport> {
    return this.connect(() => invoke("daemon_open", { home }));
  }

  static openWsl(): Promise<TauriTransport> {
    return this.connect(() => invoke("open_wsl"));
  }

  private static async connect(open: () => Promise<{ connection: string }>): Promise<TauriTransport> {
    const transport = new TauriTransport();
    try {
      transport.unlisten.push(await listen<{ connection: string; frame: unknown }>("daemon://frame", event => {
        if (!transport.connection) transport.queued.push(event.payload);
        else if (event.payload.connection === transport.connection) for (const cb of [...transport.frames]) cb(event.payload.frame);
      }));
      transport.unlisten.push(await listen<{ connection: string; reason: string }>("daemon://closed", event => {
        if (!transport.connection) transport.closedEvents.push(event.payload);
        else if (event.payload.connection === transport.connection) for (const cb of [...transport.closes]) cb(event.payload.reason);
      }));
      const result = await open();
      transport.connection = result.connection;
      return transport;
    } catch (error) { transport.unlisten.forEach(stop => stop()); throw error; }
  }
  async send(frame: ClientFrame) { await invoke("daemon_send", { connection: this.connection, frame }); }
  onFrame(cb: (frame: unknown) => void) {
    this.frames.add(cb);
    for (const event of this.queued.splice(0)) if (event.connection === this.connection) queueMicrotask(() => cb(event.frame));
    return () => { this.frames.delete(cb); };
  }
  onClose(cb: (reason: string) => void) {
    this.closes.add(cb);
    for (const event of this.closedEvents.splice(0)) if (event.connection === this.connection) queueMicrotask(() => cb(event.reason));
    return () => { this.closes.delete(cb); };
  }
  async close() {
    this.unlisten.splice(0).forEach(stop => stop());
    await invoke("daemon_close", { connection: this.connection });
  }
}


export interface TauriSshTarget {
  host: string;
  username?: string | null;
  port?: number | null;
  identityFile?: string | null;
  profileId?: string | null;
}

/** Older shells send only the reference and kind. */
export type TauriSshPrompt = Pick<SshPrompt, "reference" | "kind"> &
  Partial<Pick<SshPrompt, "text" | "expiresAtMs">>;

interface TauriSshInteraction {
  prompt: (prompt: TauriSshPrompt) => Promise<string | null>;
  signal?: AbortSignal;
}

export class TauriSshError extends Error {
  constructor(readonly state: SshState, message: string, readonly detail: string) {
    super(message);
  }
}

export function tauriSshError(error: unknown): Error {
  if (
    typeof error === "object" && error !== null
    && "state" in error && isSshState(error.state)
    && "message" in error && typeof error.message === "string"
    && "detail" in error && typeof error.detail === "string"
  ) return new TauriSshError(error.state, error.message, error.detail);
  if (error instanceof Error) return error;
  if (typeof error === "string") return new Error(error);
  return new Error("SSH setup failed");
}

export async function openTauriProfile(profileId: string): Promise<string> {
  try {
    const { connection } = await invoke<{ connection: string }>("open_profile", { profileId, typedErrors: true });
    return connection;
  } catch (error) {
    throw tauriSshError(error);
  }
}

/** Keep the provisional grant after the registry admits and saves the environment. */
export async function finishTauriSshSetup(profileId: string, keep: boolean): Promise<void> {
  try {
    await invoke("ssh_setup_finish", { profileId, keep });
  } catch (error) {
    throw tauriSshError(error);
  }
}

export function saveTauriSshSetup<Profile extends { id: string }>(
  { target, ...interaction }: TauriSshInteraction & { target: TauriSshTarget },
): Promise<Profile> {
  return withTauriSshSetup(interaction, async setup => {
    const profile = await invoke<Profile>("ssh_setup_save", { setup, target });
    if (interaction.signal?.aborted && !target.profileId) {
      await finishTauriSshSetup(profile.id, false).catch(() => {});
      throw sshSetupCancelled();
    }
    return profile;
  });
}

/** Reauthenticate a saved SSH route after its master is lost, then retry the profile open. */
export function reconnectTauriSshProfile(
  { profileId, ...interaction }: TauriSshInteraction & { profileId: string },
): Promise<void> {
  return withTauriSshSetup(interaction, setup => invoke("ssh_setup_reconnect", { setup, profileId }));
}

function sshSetupCancelled(): TauriSshError {
  return new TauriSshError("cancelled", "SSH setup cancelled", "");
}

async function withTauriSshSetup<T>(
  { prompt, signal }: TauriSshInteraction,
  run: (setup: string) => Promise<T>,
): Promise<T> {
  if (signal?.aborted) throw sshSetupCancelled();
  const prompts = new Channel<TauriSshPrompt>();
  let setup: string;
  try {
    setup = await invoke<string>("ssh_setup_begin", { prompts, promptDetails: true });
  } catch (error) {
    throw tauriSshError(error);
  }
  const cancel = () => { void invoke("ssh_setup_cancel", { setup }).catch(() => {}); };
  let active = true;
  prompts.onmessage = (challenge) => {
    void Promise.resolve().then(() => signal?.aborted || !active ? null : prompt(challenge))
      .catch(() => null)
      .then(answer => {
        if (active && !signal?.aborted) return invoke("ssh_setup_reply", { setup, reference: challenge.reference, answer });
      })
      .catch(cancel);
  };
  signal?.addEventListener("abort", cancel, { once: true });
  try {
    if (signal?.aborted) {
      cancel();
      throw sshSetupCancelled();
    }
    return await run(setup);
  } catch (error) {
    throw tauriSshError(error);
  } finally {
    active = false;
    signal?.removeEventListener("abort", cancel);
    prompts.onmessage = () => {};
  }
}

export interface TauriWslState {
  enabled: boolean;
  distro: string | null;
  available: boolean;
  wslOnly: boolean;
  distros: { name: string; isDefault: boolean; version: 1 | 2 }[];
  preflightError: string | null;
}

export function getTauriWslState(): Promise<TauriWslState> {
  return invoke("get_wsl_state");
}

export function configureTauriWsl(preferences: {
  mode: "native" | "combined" | "wsl_only";
  distro: string | null;
}): Promise<TauriWslState> {
  return invoke("configure_wsl", { preferences });
}
