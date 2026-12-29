import type { GuestEvent, GuestJoin, GuestPage, GuestSend } from "./generated/protocol";

/**
 * - `ended`: this browser may not read the share, because the link or its access is no longer good
 *   or it never joined
 * - `used`: the link was already used
 * - `busy`: too many attempts or messages at once
 * - `away`: the machine did not take the request
 * - `unknown`: no usable answer arrived, so the machine may have acted
 */
export type GuestFailure = "ended" | "used" | "busy" | "away" | "unknown";

/** The message names no address, secret or text. */
export class GuestError extends Error {
  override readonly name = "GuestError";
  constructor(readonly reason: GuestFailure) {
    super(`The shared thread is not available: ${reason}`);
  }
}

// A relay answers 401 for a browser that never joined, where the machine itself answers 403.
const failures: Partial<Record<number, GuestFailure>> = { 401: "ended", 403: "ended", 404: "ended", 409: "used", 429: "busy", 503: "away" };

const WAIT_MS = 20_000;

const message = (value: any) => typeof value?.id === "string" && Number.isSafeInteger(value.revision)
  && (value.role === "user" || value.role === "assistant") && typeof value.text === "string";
const sent = (value: any) => typeof value?.id === "string" && typeof value.text === "string"
  && (value.accepted == null || typeof value.accepted === "boolean");
const list = (value: any, item: (value: any) => boolean) => Array.isArray(value) && value.every(item);
const page = (value: any) => list(value?.messages, message) && typeof value.earlier === "boolean";

const checks: Record<GuestEvent["type"], (event: any) => boolean> = {
  waiting: () => true,
  view: ({ view }) => typeof view?.title === "string" && typeof view.name === "string"
    && Number.isSafeInteger(view.expires_at_ms) && typeof view.messages === "boolean" && page(view.page) && list(view.sent, sent),
  messages: ({ messages }) => list(messages, message),
  text: ({ id, revision, append }) => typeof id === "string" && Number.isSafeInteger(revision) && typeof append === "string",
  sent: (event) => list(event.sent, sent),
  ended: () => true,
};

function parseEvent(data: string): GuestEvent | null {
  try {
    const event = JSON.parse(data);
    return Object.hasOwn(checks, event?.type) && checks[event.type as GuestEvent["type"]](event) ? event : null;
  } catch {
    return null;
  }
}

function pause(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    const done = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", done);
      resolve();
    };
    const timer = setTimeout(done, ms);
    signal.addEventListener("abort", done);
    if (signal.aborted) done();
  });
}

/** One shared thread, at the origin that served the page. An HttpOnly cookie identifies a guest who
 * joined. Apart from `watch`, each call sends one request and never retries. */
export class GuestClient {
  readonly #path: string;

  constructor(share: string) {
    this.#path = `/api/guest/${encodeURIComponent(share)}`;
  }

  /** Uses the one-time link. After `unknown` the link may be used up: `state` tells if this browser got in. */
  async join(join: GuestJoin): Promise<void> {
    await this.#request("/join", join);
  }

  /** Resolves in a browser that joined, also while the owner has not let it in yet. */
  async state(signal?: AbortSignal): Promise<void> {
    await this.#request("", undefined, signal);
  }

  /** The messages before one that is shown. */
  async earlier(before: string, signal?: AbortSignal): Promise<GuestPage> {
    const response = await this.#request(`/earlier/${encodeURIComponent(before)}`, undefined, signal);
    const body: unknown = await response.json().catch(() => null);
    signal?.throwIfAborted();
    if (!page(body)) throw new GuestError("unknown");
    return body as GuestPage;
  }

  /** The machine takes each ID once, so a message with an `unknown` outcome can go again under its ID. */
  async send(send: GuestSend): Promise<void> {
    await this.#request("/messages", send);
  }

  /**
   * Publishes events in order until `ended`, the last one, or until `signal` aborts. A lost
   * connection calls `lost` and starts over by itself, with `waiting` or `view` first.
   */
  async watch(signal: AbortSignal, publish: (event: GuestEvent) => void, lost: () => void): Promise<void> {
    for (let attempt = 0; !signal.aborted; attempt++) {
      // EventSource does not say why it was refused.
      const failure: unknown = await this.state(signal).then(() => null, (error: unknown) => error);
      if (signal.aborted) return;
      if (failure instanceof GuestError && failure.reason === "ended") return publish({ type: "ended" });
      if (!failure) {
        const ended = await this.#connection(signal, (event) => {
          attempt = 0;
          publish(event);
        });
        if (ended || signal.aborted) return;
      }
      lost();
      await pause(Math.min(15_000, 1_000 * 2 ** attempt), signal);
    }
  }

  #connection(signal: AbortSignal, publish: (event: GuestEvent) => void) {
    return new Promise<boolean>((resolve) => {
      const source = new EventSource(`${this.#path}/events`);
      const close = (ended: boolean) => {
        source.close();
        signal.removeEventListener("abort", abort);
        resolve(ended);
      };
      const abort = () => close(false);
      signal.addEventListener("abort", abort);
      source.onerror = abort;
      source.onmessage = ({ data }: MessageEvent<string>) => {
        const event = parseEvent(data);
        // Skipping one event would leave a hole in what is shown.
        if (!event) return abort();
        if (event.type === "ended") close(true);
        publish(event);
      };
    });
  }

  async #request(path: string, body?: GuestJoin | GuestSend, signal?: AbortSignal): Promise<Response> {
    const timeout = AbortSignal.timeout(WAIT_MS);
    let response: Response;
    try {
      response = await fetch(this.#path + path, {
        method: body ? "POST" : "GET",
        ...(body ? { body: JSON.stringify(body), headers: { "content-type": "application/json" } } : {}),
        mode: "same-origin",
        redirect: "error",
        cache: "no-store",
        // WebKit sends Origin: null on POST under no-referrer, and the machine checks the origin.
        referrerPolicy: "strict-origin",
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      });
    } catch {
      signal?.throwIfAborted();
      throw new GuestError("unknown");
    }
    if (!response.ok) throw new GuestError(failures[response.status] ?? "unknown");
    return response;
  }
}
