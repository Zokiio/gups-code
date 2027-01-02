import { GUEST_ATTACHMENT_UPLOAD_CHUNK_BYTES } from "./generated/version";
import type {
  GuestAttachmentBegin,
  GuestAttachmentStaged,
  GuestEvent,
  GuestJoin,
  GuestPage,
  GuestSend,
} from "./generated/protocol";

/**
 * - `ended`: this browser may not read the share, because the link or its access is no longer good
 *   or it never joined
 * - `used`: the link was already used
 * - `busy`: too many attempts or messages at once
 * - `away`: the machine did not take the request
 * - `empty`: message has neither text nor attachments
 * - `too_many_files`: message exceeds 4 attached files
 * - `too_large`: attached files exceed 10 MiB per message (or chunk exceeds limit)
 * - `unsupported_file`: zero-byte, spoofed, or unsupported image format
 * - `files_busy`: share pending/staged attachment quota (20 MiB) or daemon cap reached
 * - `unknown`: no usable answer arrived, so the machine may have acted
 */
export type GuestFailure =
  | "ended"
  | "used"
  | "busy"
  | "away"
  | "empty"
  | "too_many_files"
  | "too_large"
  | "unsupported_file"
  | "files_busy"
  | "unknown";

/** The message names no address, secret or text. */
export class GuestError extends Error {
  override readonly name = "GuestError";
  constructor(readonly reason: GuestFailure) {
    super(`The shared thread is not available: ${reason}`);
  }
}

export type GuestUploadSource =
  | { id: string; name: string; mime: string; bytes: Uint8Array }
  | { id: string; file: Blob; name?: string; mime?: string };

export interface GuestUploadOptions {
  signal?: AbortSignal;
  chunkBytes?: number;
  onProgress?: (uploaded: number, total: number) => void;
}

// A relay answers 401 for a browser that never joined, where the machine itself answers 403.
const failures: Partial<Record<number, GuestFailure>> = {
  401: "ended",
  403: "ended",
  404: "ended",
  409: "used",
  413: "too_large",
  429: "busy",
  503: "away",
};

const bodyFailures = new Set<GuestFailure>([
  "empty",
  "too_many_files",
  "too_large",
  "unsupported_file",
  "files_busy",
]);

const WAIT_MS = 20_000;

const message = (value: any) => typeof value?.id === "string" && Number.isSafeInteger(value.revision)
  && (value.role === "user" || value.role === "assistant") && typeof value.text === "string";
const attachment = (value: any) => typeof value?.id === "string" && typeof value.name === "string"
  && (value.kind === "image" || value.kind === "file") && typeof value.mime === "string"
  && Number.isSafeInteger(value.size) && value.size > 0
  && typeof value.digest === "string" && value.digest.length === 64;
const sent = (value: any) => typeof value?.id === "string" && typeof value.text === "string"
  && (value.accepted == null || typeof value.accepted === "boolean")
  && (value.attachments === undefined || list(value.attachments, attachment));
const staged = (value: any) => typeof value?.id === "string"
  && Number.isSafeInteger(value.offset) && value.offset >= 0
  && Number.isSafeInteger(value.size) && value.size > 0 && value.offset <= value.size;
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

async function failureReason(response: Response): Promise<GuestFailure> {
  const body = await response.json().catch(() => null) as { error?: unknown } | null;
  if (typeof body?.error === "string" && bodyFailures.has(body.error as GuestFailure)) {
    return body.error as GuestFailure;
  }
  return failures[response.status] ?? "unknown";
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

  /** Starts staging one file attachment on this share. Idempotent for matching metadata. */
  async beginAttachment(request: GuestAttachmentBegin, signal?: AbortSignal): Promise<GuestAttachmentStaged> {
    const response = await this.#request("/attachments/begin", request, signal);
    const body: unknown = await response.json().catch(() => null);
    signal?.throwIfAborted();
    if (!staged(body) || (body as GuestAttachmentStaged).id !== request.id) {
      throw new GuestError("unknown");
    }
    return body as GuestAttachmentStaged;
  }

  /** Appends one raw byte chunk (`<= 512 KiB`) to a staged attachment at `offset`. */
  async uploadAttachmentChunk(
    id: string,
    offset: number,
    chunk: Uint8Array,
    signal?: AbortSignal,
  ): Promise<GuestAttachmentStaged> {
    if (!Number.isSafeInteger(offset) || offset < 0 || chunk.byteLength === 0
      || chunk.byteLength > GUEST_ATTACHMENT_UPLOAD_CHUNK_BYTES) {
      throw new GuestError("unknown");
    }
    const response = await this.#fetch(`/attachments/${encodeURIComponent(id)}/chunk`, {
      method: "POST",
      body: new Uint8Array(chunk),
      headers: {
        "content-type": "application/octet-stream",
        "x-upload-offset": String(offset),
      },
    }, signal);
    const body: unknown = await response.json().catch(() => null);
    signal?.throwIfAborted();
    if (!staged(body) || (body as GuestAttachmentStaged).id !== id) {
      throw new GuestError("unknown");
    }
    return body as GuestAttachmentStaged;
  }

  /** Uploads a complete file in bounded chunks (`<= 512 KiB` each), resuming from `beginAttachment`'s offset. */
  async uploadAttachment(
    source: GuestUploadSource,
    options?: GuestUploadOptions,
  ): Promise<GuestAttachmentStaged> {
    const signal = options?.signal;
    signal?.throwIfAborted();
    let bytes: Uint8Array;
    let name: string;
    let mime: string;
    if ("bytes" in source) {
      bytes = source.bytes;
      name = source.name;
      mime = source.mime;
    } else {
      bytes = new Uint8Array(await source.file.arrayBuffer());
      signal?.throwIfAborted();
      const fileName = "name" in source.file && typeof (source.file as File).name === "string"
        ? (source.file as File).name
        : "";
      name = source.name ?? fileName;
      mime = source.mime ?? source.file.type ?? "";
    }
    if (bytes.byteLength === 0) throw new GuestError("unsupported_file");
    const step = Math.max(
      1,
      Math.min(
        Math.floor(options?.chunkBytes ?? GUEST_ATTACHMENT_UPLOAD_CHUNK_BYTES),
        GUEST_ATTACHMENT_UPLOAD_CHUNK_BYTES,
      ),
    );
    let current = await this.beginAttachment({
      id: source.id,
      name,
      mime: mime || "application/octet-stream",
      size: bytes.byteLength,
    }, signal);
    options?.onProgress?.(current.offset, bytes.byteLength);
    while (current.offset < bytes.byteLength) {
      signal?.throwIfAborted();
      const start = current.offset;
      const end = Math.min(start + step, bytes.byteLength);
      const next = await this.uploadAttachmentChunk(source.id, start, bytes.subarray(start, end), signal);
      if (next.offset !== end) throw new GuestError("unknown");
      current = next;
      options?.onProgress?.(current.offset, bytes.byteLength);
    }
    return current;
  }

  /** Fetches one guest attachment via `fetch()` (`Sec-Fetch-Dest: empty`, safe across relays). */
  async downloadAttachment(
    id: string,
    signal?: AbortSignal,
  ): Promise<{ bytes: Uint8Array; mime: string; blob: Blob }> {
    const response = await this.#fetch(`/attachments/${encodeURIComponent(id)}`, { method: "GET" }, signal);
    const buffer = await response.arrayBuffer().catch(() => null);
    signal?.throwIfAborted();
    if (!buffer) throw new GuestError("unknown");
    const rawType = response.headers.get("content-type") ?? "application/octet-stream";
    const mime = rawType.split(";")[0]?.trim().toLowerCase() || "application/octet-stream";
    const bytes = new Uint8Array(buffer);
    return { bytes, mime, blob: new Blob([bytes], { type: mime }) };
  }

  /** The machine takes each ID once, so a message with an `unknown` outcome can go again under its ID. */
  async send(send: GuestSend, signal?: AbortSignal): Promise<void> {
    await this.#request("/messages", send, signal);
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

  async #request(
    path: string,
    body?: GuestJoin | GuestSend | GuestAttachmentBegin,
    signal?: AbortSignal,
  ): Promise<Response> {
    return this.#fetch(
      path,
      {
        method: body ? "POST" : "GET",
        ...(body ? { body: JSON.stringify(body), headers: { "content-type": "application/json" } } : {}),
      },
      signal,
    );
  }

  async #fetch(path: string, init: RequestInit, signal?: AbortSignal): Promise<Response> {
    const timeout = AbortSignal.timeout(WAIT_MS);
    let response: Response;
    try {
      response = await fetch(this.#path + path, {
        ...init,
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
    if (!response.ok) throw new GuestError(await failureReason(response));
    return response;
  }
}
