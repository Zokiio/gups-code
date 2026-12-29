import type { ClientFrame } from "./generated/protocol";
export interface Transport {
  send(frame: ClientFrame): Promise<void>;
  onFrame(cb: (frame: unknown) => void): () => void;
  onClose(cb: (reason: string) => void): () => void;
  close(): Promise<void>;
  /** True when a long inbound frame reports progress before it is complete. */
  readonly reportsInboundProgress?: boolean;
  /** Reports partial I/O while a frame is in flight. Complete messages arrive through onFrame. */
  onProgress?(callback: () => void): () => void;
  /** Bytes accepted by `send` that have not reached the network. */
  outboundBufferedBytes?(): number;
}
/** Browser/WebSocket transport contract for framed JSON protocol messages. */
export interface WebSocketTransport extends Transport {
  readonly url: string;
}
