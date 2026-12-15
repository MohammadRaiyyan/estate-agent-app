/**
 * Contracts for the agent's tools. The server implements them; the browser
 * renders their inputs/outputs as interactive widgets. Keeping the schemas
 * here gives both sides one source of truth without importing server code.
 */
import { z } from "zod";
import { type MortgageBreakdown, mortgageInputSchema } from "./mortgage.ts";
import { type Listing, propertyTypes, timeSlots } from "./schemas.ts";

export const searchListingsInputSchema = z.object({
  query: z
    .string()
    .min(1)
    .max(300)
    .describe(
      "What the buyer is looking for, in their own words, e.g. 'quiet family home with a garden'",
    ),
  city: z.string().max(80).optional(),
  maxPrice: z.number().min(0).optional().describe("Maximum price in USD"),
  minBedrooms: z.number().int().min(0).max(20).optional(),
  propertyType: z.enum(propertyTypes).optional(),
  limit: z.number().int().min(1).max(6).default(4),
});
export type SearchListingsInput = z.infer<typeof searchListingsInputSchema>;
/** Filters the search loosened, in order, because nothing matched the buyer's exact criteria. */
export const relaxableFilters = ["propertyType", "minBedrooms", "maxPrice"] as const;
export type RelaxedFilter = (typeof relaxableFilters)[number];
export type SearchListingsOutput = { listings: Listing[]; relaxed: RelaxedFilter[] };

export const searchKnowledgeInputSchema = z.object({
  question: z
    .string()
    .min(1)
    .max(300)
    .describe("A question about buying, renting, fees or the process"),
});
export type SearchKnowledgeInput = z.infer<typeof searchKnowledgeInputSchema>;
export type KnowledgeSource = { id: string; title: string; content: string };
export type SearchKnowledgeOutput = { sources: KnowledgeSource[] };

export { mortgageInputSchema as calculateMortgageInputSchema };
export type CalculateMortgageInput = z.input<typeof mortgageInputSchema>;
export type CalculateMortgageOutput = MortgageBreakdown;

export const scheduleViewingInputSchema = z.object({
  listingId: z.string().min(1).max(64),
  date: z.iso.date().describe("Viewing date, YYYY-MM-DD"),
  timeSlot: z.enum(timeSlots),
  contactName: z.string().min(1).max(100),
});
export type ScheduleViewingInput = z.infer<typeof scheduleViewingInputSchema>;
export type ScheduleViewingOutput = {
  bookingId: string;
  listingTitle: string;
  date: string;
  timeSlot: ScheduleViewingInput["timeSlot"];
};
