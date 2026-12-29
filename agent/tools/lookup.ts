import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description: "Look something up.",
  inputSchema: z.object({ n: z.number() }),
  execute: async ({ n }) => ({ n }),
});
