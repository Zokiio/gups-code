import { BACKGROUND_CHUNK_BYTES, MAX_BACKGROUND_BYTES } from "./generated/version";
import type { GupsClient } from "./client-core";
import type {
  Call, EnvironmentTheme, EnvironmentThemesUpdate, Reply, ThemeBackgroundMime,
} from "./generated/protocol";

type PublishTheme = Omit<Extract<Call, { type: "publish_environment_theme" }>, "type">;
type SetDefaultTheme = Omit<Extract<Call, { type: "set_environment_default_theme" }>, "type">;

/** Publish a theme, optionally selecting it as the default in the same call. */
export async function publishEnvironmentTheme(client: GupsClient, request: PublishTheme): Promise<void> {
  const reply = await client.call({ ...request, type: "publish_environment_theme" });
  if (reply.type !== "publish_environment_theme") throw new Error("Expected environment theme publish reply");
}

/** Supply an empty theme_id to clear the default, or omit it to change only appearance. */
export async function setEnvironmentDefaultTheme(client: GupsClient, request: SetDefaultTheme): Promise<void> {
  const reply = await client.call({ ...request, type: "set_environment_default_theme" });
  if (reply.type !== "set_environment_default_theme") throw new Error("Expected environment default theme reply");
}

type BackgroundChunk = Extract<Reply, { type: "read_environment_theme_background" }>;

/** Publishes the first full list and each replacement. Aborting resolves and cancels the watch. */
export function watchEnvironmentThemes(
  client: GupsClient,
  signal: AbortSignal,
  publish: (themes: readonly EnvironmentTheme[]) => void,
): Promise<void> {
  return watchEnvironmentThemeUpdates(client, signal, update => publish(update.themes));
}

/** Includes default_selection when both peers opted into theme publication. */
export async function watchEnvironmentThemeUpdates(
  client: GupsClient,
  signal: AbortSignal,
  publish: (update: EnvironmentThemesUpdate) => void,
): Promise<void> {
  if (signal.aborted) return;
  const watch = client.call({ type: "watch_environment_themes" });
  const abort = () => { void watch.cancel().catch(() => {}); };
  signal.addEventListener("abort", abort, { once: true });
  // A synchronous transport can abort while sending the watch request.
  if (signal.aborted) abort();
  try {
    for (;;) {
      const item = await watch.next();
      if (item.done || signal.aborted) return;
      if (item.value.frame !== "environment_themes") throw new Error("Expected environment themes update");
      publish(item.value.body.update);
    }
  } finally {
    signal.removeEventListener("abort", abort);
    if (signal.aborted) await watch.cancel().catch(() => {});
    else await watch.cancel();
  }
}

/** Assembles one published background at its named revision. */
export async function readEnvironmentThemeBackground(
  client: GupsClient,
  request: { readonly themeId: string; readonly revision: string },
  signal?: AbortSignal,
): Promise<{ mime: ThemeBackgroundMime; bytes: Uint8Array }> {
  async function read(offset: number): Promise<BackgroundChunk> {
    signal?.throwIfAborted();
    const chunk = await client.call({
      type: "read_environment_theme_background",
      theme_id: request.themeId,
      revision: request.revision,
      offset,
    });
    signal?.throwIfAborted();
    if (chunk.type !== "read_environment_theme_background" ||
        chunk.theme_id !== request.themeId || chunk.revision !== request.revision ||
        chunk.offset !== offset || chunk.size > MAX_BACKGROUND_BYTES ||
        chunk.bytes.length !== Math.min(BACKGROUND_CHUNK_BYTES, chunk.size - offset)) {
      throw new Error("Invalid environment theme background chunk");
    }
    return chunk;
  }

  const first = await read(0);
  const bytes = new Uint8Array(first.size);
  bytes.set(first.bytes);
  for (let offset = first.bytes.length; offset < first.size; offset += BACKGROUND_CHUNK_BYTES) {
    const next = await read(offset);
    if (next.size !== first.size || next.mime !== first.mime) throw new Error("Environment theme background changed");
    bytes.set(next.bytes, offset);
  }
  return { mime: first.mime, bytes };
}

/** Reader matching the facade's watch and background methods. */
export const environmentThemesReader = {
  watch: watchEnvironmentThemes,
  background: readEnvironmentThemeBackground,
};
