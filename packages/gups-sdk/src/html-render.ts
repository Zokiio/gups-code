import { HTML_RENDER_CHUNK_BYTES, HTML_RENDER_MAX_PAGE_BYTES } from "./generated/version";
import { sha256Hex } from "./sha256";
import type { GupsClient } from "./client-core";
import type { HtmlRenderReadRequest } from "./generated/protocol";

/**
 * Read every chunk of a published document and verify its digest before creating a Blob. An aborted
 * `signal` stops before the next chunk is asked for and rejects with its reason.
 */
export async function readHtmlRenderBlob(
  client: GupsClient,
  request: Omit<HtmlRenderReadRequest, "offset">,
  options: { readonly signal?: AbortSignal } = {},
): Promise<{ blob: Blob; title: string; height: number }> {
  const { signal } = options;
  signal?.throwIfAborted();
  const first = await client.readHtmlRender({ ...request, offset: 0 });
  if (!Number.isSafeInteger(first.total_bytes) || first.total_bytes < 1 ||
      first.total_bytes > HTML_RENDER_MAX_PAGE_BYTES || first.mime_type !== "text/html; charset=utf-8") {
    throw new Error("Invalid HTML render metadata");
  }
  const bytes = new Uint8Array(first.total_bytes);
  for (let offset = 0; offset < bytes.length; offset += HTML_RENDER_CHUNK_BYTES) {
    signal?.throwIfAborted();
    const chunk = offset === 0 ? first : await client.readHtmlRender({ ...request, offset });
    const data = atob(chunk.bytes_base64);
    const length = Math.min(HTML_RENDER_CHUNK_BYTES, bytes.length - offset);
    if (chunk.offset !== offset || chunk.total_bytes !== first.total_bytes ||
        chunk.sha256 !== first.sha256 || chunk.mime_type !== first.mime_type ||
        chunk.title !== first.title || chunk.height !== first.height ||
        data.length !== length || chunk.eof !== (offset + length === bytes.length)) {
      throw new Error("Invalid HTML render chunk");
    }
    for (let index = 0; index < data.length; index += 1) {
      bytes[offset + index] = data.charCodeAt(index);
    }
  }
  signal?.throwIfAborted();
  const digest = await sha256Hex(bytes);
  if (digest !== first.sha256) throw new Error("HTML render digest mismatch");
  return { blob: new Blob([bytes], { type: first.mime_type }), title: first.title, height: first.height };
}
