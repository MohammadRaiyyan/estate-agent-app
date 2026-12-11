import { calculateMortgage } from "@estate/shared/mortgage";
import {
  calculateMortgageInputSchema,
  scheduleViewingInputSchema,
  searchKnowledgeInputSchema,
  searchListingsInputSchema,
} from "@estate/shared/tools";
import { tool } from "ai";
import type { Database } from "../db/client.ts";
import { bookings } from "../db/schema.ts";
import type { Embedder } from "../ai/embedder.ts";
import type { Listing } from "@estate/shared/schemas";
import { findHomes, findListing, searchKnowledge } from "../rag/retriever.ts";

export type ToolDeps = { db: Database; embedder: Embedder; chatId: string };

// The UI gets full listings (with photos); the model only needs the facts.
const forModel = ({ photos: _photos, ...facts }: Listing) => facts;

/**
 * Every tool validates its input with the shared Zod schema, so the model
 * cannot call them with malformed or out-of-range arguments.
 */
export function createAgentTools({ db, embedder, chatId }: ToolDeps) {
  return {
    searchListings: tool({
      description:
        "Search homes for sale. Put what the buyer wants in `query` and use filters only for hard limits they stated. If nothing matches exactly, the result has the closest homes and `relaxed` names the filters that were loosened.",
      inputSchema: searchListingsInputSchema,
      execute: (input) => findHomes({ db, embedder }, input),
      toModelOutput: ({ output }) => ({
        type: "json",
        value: { listings: output.listings.map(forModel), relaxed: output.relaxed },
      }),
    }),

    searchKnowledge: tool({
      description:
        "Look up trusted guidance about buying a home, costs, inspections, HOAs and viewings.",
      inputSchema: searchKnowledgeInputSchema,
      execute: async ({ question }) => ({
        sources: await searchKnowledge({ db, embedder }, question),
      }),
    }),

    calculateMortgage: tool({
      description: "Calculate the monthly payment for a fixed-rate mortgage.",
      inputSchema: calculateMortgageInputSchema,
      execute: async (input) => calculateMortgage(input),
    }),

    scheduleViewing: tool({
      description: "Book an in-person viewing of a listing.",
      inputSchema: scheduleViewingInputSchema,
      // Human in the loop: the buyer must approve in the UI before this runs.
      needsApproval: true,
      execute: async (input) => {
        const listing = await findListing(db, input.listingId);
        if (!listing) throw new Error("That listing no longer exists.");
        if (input.date < new Date().toISOString().slice(0, 10)) {
          throw new Error("The viewing date must be today or later.");
        }

        const [booking] = await db
          .insert(bookings)
          .values({ chatId, ...input })
          .returning({ id: bookings.id });

        return {
          bookingId: booking!.id,
          listingTitle: listing.title,
          date: input.date,
          timeSlot: input.timeSlot,
        };
      },
    }),
  };
}

export type AgentToolSet = ReturnType<typeof createAgentTools>;
