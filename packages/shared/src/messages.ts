import type { UIMessage } from "ai";
import type {
  CalculateMortgageInput,
  CalculateMortgageOutput,
  ScheduleViewingInput,
  ScheduleViewingOutput,
  SearchKnowledgeInput,
  SearchKnowledgeOutput,
  SearchListingsInput,
  SearchListingsOutput,
} from "./tools.ts";

export type AgentTools = {
  searchListings: { input: SearchListingsInput; output: SearchListingsOutput };
  searchKnowledge: { input: SearchKnowledgeInput; output: SearchKnowledgeOutput };
  calculateMortgage: { input: CalculateMortgageInput; output: CalculateMortgageOutput };
  scheduleViewing: { input: ScheduleViewingInput; output: ScheduleViewingOutput };
};

export type GuardrailNotice = { action: "blocked" | "redacted"; reason: string };

export type AgentMetadata = {
  createdAt?: number;
  guardrail?: GuardrailNotice;
};

type AgentDataParts = {};

/** The one message type shared by the server, the database and the UI. */
export type AgentUIMessage = UIMessage<AgentMetadata, AgentDataParts, AgentTools>;
export type AgentPart = AgentUIMessage["parts"][number];

export function messageText(message: Pick<AgentUIMessage, "parts">): string {
  return message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("\n");
}
