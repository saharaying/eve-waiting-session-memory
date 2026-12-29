# eve: sessions waiting for the user stay in memory

Minimal reproduction for an eve issue. A session that waits at `ask_question` keeps its live dynamic
definitions in the server's memory, and keeps more of them the more model calls the turn made.

```bash
npm install
npm run build
npm run repro
```

No model provider is called: `agent/agent.ts` uses `mockModel`. The agent has one memory slot with one
tool, one plain tool, and `ask_question`.

`repro.mjs` starts the built server, opens 5 sessions to warm up and then 30 more, and prints what each
of the 30 keeps after a full garbage collection. `probe.mjs` is loaded into the server to run the
collection and read `process.memoryUsage()`.

On eve 1.30.0, Node 24.21.0, macOS arm64:

```text
waiting   steps= 2  live sessions 5 -> 35  kept per session 0.88 MB
waiting   steps= 8  live sessions 5 -> 35  kept per session 1.69 MB
waiting   steps=16  live sessions 5 -> 35  kept per session 3.02 MB
answered  steps=16  live sessions 0 -> 0  kept per session 0.27 MB
```
