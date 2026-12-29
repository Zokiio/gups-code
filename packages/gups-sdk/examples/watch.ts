import { GupsClient, listProjects, listThreads, watchCatalog } from "../src/index";
import { NodeUnixTransport } from "../src/node";
const socket = process.argv[2];
if (!socket) throw new Error("Usage: pnpm exec tsx examples/watch.ts SOCKET");
const client = await GupsClient.connect(await NodeUnixTransport.open(socket), { client: "gups-sdk-watch" });
try {
  console.log(JSON.stringify(await listProjects(client)));
  console.log(JSON.stringify(await listThreads(client)));
  for await (const item of watchCatalog(client)) console.log(JSON.stringify(item));
} finally { await client.close(); }
