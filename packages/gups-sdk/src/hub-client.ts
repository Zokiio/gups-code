import { safeNumbers } from "./codec-lite";
import type {
  Action, AdminAction, AdminRequest, AdminResponse, AppCode, AppSession, AppSignIn, Failure, Request, Response as HubResponse,
  SignIn, SignInMethod, SignInStart,
} from "./generated/hub";
import { randomUuid } from "./uuid";

/** The hub refused the action with a Failure and did not apply it. */
export class HubRefusedError extends Error {
  constructor(readonly id: string, readonly status: number, message: string) {
    super(message);
    this.name = "HubRefusedError";
  }
}

/** No usable answer arrived. The hub may have applied the action; read the view before repeating it. */
export class HubOutcomeUnknownError extends Error {
  constructor(readonly id: string, options?: ErrorOptions) {
    super("No usable answer arrived from the hub", options);
    this.name = "HubOutcomeUnknownError";
  }
}

/** A sign-in call failed for a reason the person can act on. The message is safe to show. */
export class HubSignInError extends Error {
  override readonly name: string = "HubSignInError";
}

/**
 * The browser got no answer it may read. It hides whether the network failed, nothing listens at
 * the address, or the hub does not allow this app's origin.
 */
export class HubUnreachableError extends HubSignInError {
  override readonly name = "HubUnreachableError";
}

/**
 * Returns the origin of a hub from its address.
 * Throws unless it is HTTPS, or HTTP on this machine, with no user, path, query or fragment.
 */
export function normalizeHubOrigin(value: string): string {
  // URL drops an empty query, fragment or user and resolves dot segments, so the text is checked first.
  if (/^https?:\/\/[^/?#@\\%\s]+\/?$/i.test(value) && URL.canParse(value)) {
    const { protocol, hostname, origin } = new URL(value);
    if (protocol === "https:" || /^(?:localhost|127\.\d+\.\d+\.\d+|\[::1\])$/.test(hostname)) return origin;
  }
  throw new TypeError("Enter the hub's HTTPS address, such as https://hub.example.com");
}

/** Client for one hub. Each call sends one request and never retries. */
export class HubClient {
  readonly #token: string | null;
  readonly #origin: string | undefined;

  /**
   * Without an origin this reaches the hub that served the page, where a null token sends the
   * hub's own session cookie. With an origin it sends only the token, never cookies.
   */
  constructor(token: string | null, origin?: string) {
    if (token !== null) checkToken(token);
    else if (origin !== undefined) throw new TypeError("A hub at another origin needs a token");
    this.#token = token;
    this.#origin = origin === undefined ? undefined : normalizeHubOrigin(origin);
  }

  /**
   * The hub decides each `id` once. After an unknown outcome, sending the same action under the
   * same `id` returns the first decision instead of acting again.
   */
  async call(action: Action, signal?: AbortSignal, id: string = randomUuid()): Promise<HubResponse> {
    return command<HubResponse>(this.#origin, "action", this.#token, { id, action }, signal);
  }
}

/**
 * Administers the hub that served this page. The hub refuses every other origin and every app
 * session, so there is no origin to choose. Each call sends one request and never retries.
 */
export class HubAdminClient {
  readonly #token: string | null;

  /** A null token sends the hub's own session cookie, after corporate sign-in. */
  constructor(token: string | null) {
    if (token !== null) checkToken(token);
    this.#token = token;
  }

  /**
   * The `id` works as in `HubClient.call`. A new member's token is only ever in the first answer.
   */
  async call(action: AdminAction, signal?: AbortSignal, id: string = randomUuid()): Promise<AdminResponse> {
    return command<AdminResponse>(undefined, "admin", this.#token, { id, action }, signal);
  }
}

async function command<T extends { view: object }>(
  origin: string | undefined, path: string, token: string | null, request: Request | AdminRequest, signal?: AbortSignal,
): Promise<T> {
  signal?.throwIfAborted();
  const payload = JSON.stringify(request);
  let status: number;
  let ok: boolean;
  let body: unknown;
  try {
    ({ status, ok, body } = await send(origin, path, {
      method: "POST",
      headers: {
        "content-type": "application/json", "accept": "application/json",
        ...(token === null ? {} : { "authorization": `Bearer ${token}` }),
      },
      body: payload,
      credentials: token === null ? "same-origin" : "omit",
    }, signal));
    safeNumbers(body);
  } catch (cause) {
    signal?.throwIfAborted();
    // A JSON parse error can quote a one-time secret in the answer, so that cause is dropped.
    throw new HubOutcomeUnknownError(request.id, cause instanceof SyntaxError ? undefined : { cause });
  }
  // The hub also answers 5xx with a Failure when it cannot confirm the result.
  if (!ok && status < 500 && isFailure(body)) throw new HubRefusedError(request.id, status, body.error);
  if (!ok || !hasView(body)) throw new HubOutcomeUnknownError(request.id);
  return body as T;
}

/**
 * How people sign in to the hub at `origin`, or to the one that served this page.
 * Throws a TypeError for an address `normalizeHubOrigin` refuses, before anything is sent.
 */
export async function hubSignInMethod(signal?: AbortSignal, origin?: string): Promise<SignInMethod> {
  const hub = origin === undefined ? undefined : normalizeHubOrigin(origin);
  let answer: SignIn;
  try {
    answer = await signIn<SignIn>("sign-in", "GET", signal, hub);
  } catch (cause) {
    signal?.throwIfAborted();
    if (cause instanceof HubSignInError) throw cause;
    // fetch and an interrupted body fail with a TypeError. Anything else is an answer that isn't a hub's.
    if (!(cause instanceof TypeError)) throw notHub();
    throw new HubUnreachableError(hub === undefined ? "Can't reach the hub."
      : `Can't reach a hub at ${hub}. Check the address and your connection. The hub might also not allow this app, so ask its administrator to add ${globalThis.location?.origin ?? "its origin"}.`, { cause });
  }
  if (answer.method !== "token" && answer.method !== "oidc") throw notHub();
  return answer.method;
}

/** Begins a corporate sign-in in this browser and returns the identity provider's address to open. */
export async function startHubSignIn(signal?: AbortSignal): Promise<string> {
  return (await signIn<SignInStart>("oidc/start", "POST", signal)).location;
}

/** Ends this browser's corporate session at the hub. The identity provider's own session stays. */
export async function endHubSession(signal?: AbortSignal): Promise<void> {
  await signIn("oidc/sign-out", "POST", signal);
}

/**
 * Creates a short-lived, one-use code that signs in a Gups app as this browser's person.
 * Only the hub's own page can call this, after corporate sign-in.
 */
export async function createHubAppCode(signal?: AbortSignal): Promise<string> {
  const { code } = await appCall<AppCode>(undefined, "app/code", null, {}, signal);
  if (typeof code !== "string" || !code) throw noAnswer();
  return code;
}

/**
 * Signs a person in to the hub at `origin` as a client, and returns the client's own token. A
 * later sign-in of the same person from the same installation replaces that token. A lost answer
 * may have spent an app code, so create a new one.
 */
export async function signInHubApp(origin: string, input: AppSignIn, signal?: AbortSignal): Promise<string> {
  const { token } = await appCall<AppSession>(normalizeHubOrigin(origin), "app/sign-in", null, input, signal);
  if (typeof token !== "string" || !validToken(token)) throw noAnswer();
  return token;
}

/** Ends a client's sign-in at its hub. The machines it has stay, and so does the person's browser session. */
export async function endHubAppSession(origin: string, token: string, signal?: AbortSignal): Promise<void> {
  checkToken(token);
  await appCall(normalizeHubOrigin(origin), "app/sign-out", token, {}, signal);
}

async function signIn<T>(path: string, method: "GET" | "POST", signal?: AbortSignal, origin?: string): Promise<T> {
  const { ok, body } = await send(origin, path, { method, credentials: origin === undefined ? "same-origin" : "omit" }, signal);
  return accepted<T>(ok, body);
}

async function appCall<T>(origin: string | undefined, path: string, token: string | null, input: object, signal?: AbortSignal): Promise<T> {
  signal?.throwIfAborted();
  let answer: Awaited<ReturnType<typeof send>>;
  try {
    answer = await send(origin, path, {
      method: "POST",
      headers: {
        "content-type": "application/json", "accept": "application/json",
        ...(token === null ? {} : { "authorization": `Bearer ${token}` }),
      },
      body: JSON.stringify(input),
      credentials: origin === undefined ? "same-origin" : "omit",
    }, signal);
  } catch {
    signal?.throwIfAborted();
    // A JSON parse error can quote the code or token, so the cause is dropped.
    throw noAnswer();
  }
  return accepted<T>(answer.ok, answer.body);
}

function accepted<T>(ok: boolean, body: unknown): T {
  if (!ok) throw new HubSignInError(isFailure(body) ? body.error : "The hub could not complete the sign-in");
  if (typeof body !== "object" || body === null) throw noAnswer();
  return body as T;
}

const notHub = () => new HubSignInError("This address didn't answer like a Gups hub");

const noAnswer = () => new Error("No usable answer arrived from the hub");

const validToken = (token: string) => /^[\x21-\x7e]+$/.test(token);

function checkToken(token: string) {
  // fetch quotes an invalid header value in its error, which would expose the token.
  if (!validToken(token)) throw new TypeError("The hub token is empty or contains invalid characters");
}

async function send(origin: string | undefined, path: string, init: RequestInit, signal?: AbortSignal) {
  const response = await fetch(`${origin ?? ""}/hub/v1/${path}`, {
    mode: origin === undefined ? "same-origin" : "cors",
    redirect: "error",
    cache: "no-store",
    // WebKit sends Origin: null on POST under no-referrer, and the hub checks the origin.
    referrerPolicy: "strict-origin",
    ...init,
    ...(signal ? { signal } : {}),
  });
  return { status: response.status, ok: response.ok, body: await response.json() as unknown };
}

function isFailure(value: unknown): value is Failure {
  return typeof value === "object" && value !== null && "error" in value && typeof value.error === "string";
}

function hasView(value: unknown): value is { view: object } {
  return typeof value === "object" && value !== null && "view" in value && typeof value.view === "object" && value.view !== null;
}
