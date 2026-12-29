import { defineMemory, defineMemoryProvider } from "eve/memory";
import { defineTool } from "eve/tools";
import { z } from "zod";

const inputSchema = z.object({ text: z.string() });

/** A memory slot with one tool, whose callback closes over the step's context. */
export default defineMemory({
  description: "Notes about the user.",
  scope: "demo",
  provider: defineMemoryProvider({
    recall: { "turn.started": () => null },
    tools: ({ session }) => ({
      save: defineTool({
        description: "Save a note.",
        inputSchema,
        execute: async ({ text }) => ({ saved: text, session: session.id }),
      }),
    }),
  }),
});
