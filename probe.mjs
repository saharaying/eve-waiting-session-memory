// Loaded with --import. Reports the server's memory after a full collection.
import { createServer } from "node:http";

// `eve start` runs the built server in a child process: only that one is measured.
const isServer = process.argv[1]?.includes(".output");

if (isServer) createServer(async (request, response) => {
  for (let i = 0; i < 4; i++) {
    globalThis.gc();
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  const { heapUsed, external } = process.memoryUsage();
  const eve = globalThis.__eve_globals__;
  const live = (eve instanceof Map ? eve.get("eve.cached-slot.live-sessions") : eve?.["eve.cached-slot.live-sessions"]);
  response.end(JSON.stringify({ heapUsed, external, liveSessions: live?.size ?? null }));
})
  .listen(Number(process.env.PROBE_PORT), "127.0.0.1")
  .unref();
