// Opens sessions that all wait at ask_question, and prints what each one keeps in the server's memory.
import { spawn } from "node:child_process";
import { rmSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { Client } from "eve/client";

const SESSIONS = Number(process.env.SESSIONS ?? 30);
const PORT = Number(process.env.PORT ?? 3900);
const PROBE_PORT = PORT + 1;
const bin = join(dirname(createRequire(import.meta.url).resolve("eve/package.json")), "bin/eve.js");
const mb = (bytes) => (bytes / 1024 / 1024).toFixed(2);

const probe = async () => (await fetch(`http://127.0.0.1:${PROBE_PORT}`)).json();

async function open(client, message, answer) {
  const { session, delivery } = await client.sessions.create({ message });
  const result = await delivery.result();
  if (result.status !== "awaiting-input") throw new Error(`expected a question, got ${result.status}`);
  if (!answer) return;
  const reply = await session.respond([
    { interactionId: result.interactions[0].interactionId, text: "yes" },
  ]);
  const { status } = await reply.result();
  if (status !== "completed") throw new Error(`expected the turn to complete, got ${status}`);
}

async function measure(steps, { answer = false } = {}) {
  // Start from an empty local world, so that no session of an earlier run comes back.
  rmSync(".eve/.workflow-data", { recursive: true, force: true });
  const server = spawn(process.execPath, [bin, "start", "--host", "127.0.0.1", "--port", String(PORT)], {
    env: {
      ...process.env,
      NODE_OPTIONS: `--expose-gc --import=${new URL("./probe.mjs", import.meta.url)}`,
      PROBE_PORT: String(PROBE_PORT),
    },
    stdio: ["ignore", "ignore", "inherit"],
  });
  try {
    const client = new Client({ baseUrl: `http://127.0.0.1:${PORT}` });
    for (let i = 0; ; i++) {
      try { await client.health(); break; } catch (error) {
        if (i > 100) throw error;
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
    }
    // Warm up, so that code and caches loaded once are not counted.
    for (let i = 0; i < 5; i++) await open(client, String(steps), answer);
    const before = await probe();
    for (let i = 0; i < SESSIONS; i += 5)
      await Promise.all(Array.from({ length: 5 }, () => open(client, String(steps), answer)));
    const after = await probe();
    const kept = after.heapUsed + after.external - before.heapUsed - before.external;
    console.log(
      `${answer ? "answered" : "waiting "}  steps=${String(steps).padStart(2)}  live sessions ${before.liveSessions} -> ${after.liveSessions}  ` +
        `kept per session ${mb(kept / SESSIONS)} MB`,
    );
  } finally {
    server.kill();
    await new Promise((resolve) => server.once("exit", resolve));
  }
}

for (const steps of [2, 8, 16]) await measure(steps);
await measure(16, { answer: true });
