import { defineAgent } from "eve";
import { mockModel } from "eve/evals";

/** The message is the number of model calls before the turn waits for the user, for example "8". */
export default defineAgent({
  model: mockModel(({ lastUserMessage, toolResults }) => {
    const steps = Number(lastUserMessage);
    if (toolResults.length >= steps) return "Done.";
    return toolResults.length < steps - 1
      ? { toolCalls: [{ name: "lookup", input: { n: toolResults.length } }] }
      : { toolCalls: [{ name: "ask_question", input: { question: "Continue?" } }] };
  }),
});
