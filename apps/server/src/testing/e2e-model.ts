import type { LanguageModelV4Prompt, LanguageModelV4StreamPart } from "@ai-sdk/provider";
import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { modelTurn } from "./helpers.ts";

const cities = ["Austin", "Denver", "Seattle", "Raleigh"];

export function createE2eModel() {
  return new MockLanguageModelV4({
    doStream: async ({ prompt }) => {
      const turn = nextTurn(prompt);
      return {
        stream: simulateReadableStream({ chunks: turn.chunks, chunkDelayInMs: turn.delay }),
      };
    },
  });
}

function nextTurn(prompt: LanguageModelV4Prompt): {
  chunks: LanguageModelV4StreamPart[];
  delay: number;
} {
  const last = prompt.at(-1);
  if (last?.role === "tool") return { chunks: modelTurn.text(afterTool(last)), delay: 10 };

  const text = userText(prompt).toLowerCase();

  if (text.includes("compare every")) return { chunks: slowText(), delay: 120 };
  if (text.includes("book a viewing")) {
    return {
      chunks: modelTurn.text(
        "Happy to set that up. What's your name, and which day and time slot work for you?",
      ),
      delay: 10,
    };
  }
  const name = /(?:i'm|i am|my name is)\s+([a-z]+(?: [a-z]+)?)/i.exec(userText(prompt))?.[1];
  const listingId = [...allText(prompt).matchAll(/\(listing ([\w-]+)\)/g)].at(-1)?.[1];
  if (name && listingId) {
    return call("scheduleViewing", {
      listingId,
      date: nextSaturday(),
      timeSlot: "morning",
      contactName: name,
    });
  }
  if (/payment|mortgage|monthly/.test(text)) {
    return call("calculateMortgage", {
      price: amount(text) ?? 500_000,
      downPaymentPercent: Number(/(\d+)% down/.exec(text)?.[1] ?? 20),
      annualRatePercent: 6.5,
      years: 30,
    });
  }
  if (/closing|inspection|hoa|offer/.test(text)) return call("searchKnowledge", { question: text });
  if (/home|house|condo|apartment|townhouse/.test(text)) {
    return call("searchListings", {
      query: text,
      city: cities.find((city) => text.includes(city.toLowerCase())),
      maxPrice: amount(text),
      minBedrooms:
        Number(/(\d+)[ -]bed/.exec(text)?.[1] ?? (text.includes("family") ? 3 : 0)) || undefined,
      propertyType: ["house", "condo", "apartment", "townhouse"].find((type) =>
        text.includes(type),
      ),
    });
  }
  return {
    chunks: modelTurn.text(
      "I can search homes, estimate payments, explain the buying process and book viewings.",
    ),
    delay: 10,
  };
}

function call(name: string, input: unknown) {
  return { chunks: modelTurn.toolCall(name, input), delay: 10 };
}

function afterTool(message: Extract<LanguageModelV4Prompt[number], { role: "tool" }>): string {
  const result = message.content.find((part) => part.type === "tool-result");
  switch (result?.toolName) {
    case "searchListings":
      return "Here are the homes that fit. **The first one** stands out for its space. Want to book a viewing or estimate a payment?";
    case "calculateMortgage":
      return "That estimate assumes a 6.5% rate over 30 years, before taxes and insurance.";
    case "searchKnowledge":
      return "Closing costs usually run 2% to 5% of the price, covering lender fees, title and escrow.";
    case "scheduleViewing":
      return result.output.type === "execution-denied"
        ? "No problem, I won't book it. Want another time?"
        : "Your viewing is booked. Bring a list of questions for the agent.";
    default:
      return "Done.";
  }
}

function slowText(): LanguageModelV4StreamPart[] {
  const words = "Let me walk through each home in detail, one at a time. ".repeat(20).split(" ");
  return [
    { type: "stream-start", warnings: [] },
    { type: "text-start", id: "t1" },
    ...words.map((word) => ({ type: "text-delta" as const, id: "t1", delta: `${word} ` })),
    { type: "text-end", id: "t1" },
    ...modelTurn.text("").slice(-1),
  ];
}

function userText(prompt: LanguageModelV4Prompt): string {
  const user = prompt.findLast((message) => message.role === "user");
  if (!user) return "";
  return user.content.map((part) => (part.type === "text" ? part.text : "")).join(" ");
}

function allText(prompt: LanguageModelV4Prompt): string {
  return prompt
    .flatMap((message) =>
      message.role === "system"
        ? []
        : message.content.map((part) =>
            typeof part !== "string" && part.type === "text" ? part.text : "",
          ),
    )
    .join(" ");
}

function amount(text: string): number | undefined {
  const match = /\$(\d+(?:\.\d+)?)\s*(k|m)?/.exec(text);
  if (!match) return undefined;
  const scale = match[2] === "m" ? 1_000_000 : match[2] === "k" ? 1_000 : 1;
  return Number(match[1]) * scale;
}

function nextSaturday(): string {
  const date = new Date();
  date.setDate(date.getDate() + ((6 - date.getDay() + 7) % 7 || 7));
  return date.toISOString().slice(0, 10);
}
