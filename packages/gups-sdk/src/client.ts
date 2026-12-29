export * from "./client-core";
import { GupsClient as GupsClientCore, type ConnectionOptions } from "./client-core";
import { strictCodec } from "./decode";
import type { Transport } from "./transport";

/** Full-validation client defaulting to strict AJV schema checking (`strictCodec`). */
export class GupsClient extends GupsClientCore {
  static override connect(transport: Transport, options: ConnectionOptions): Promise<GupsClient> {
    return this.connectWithCodec(transport, options, options.codec ?? strictCodec);
  }
}
