import { z } from "zod";
import { localeSchema } from "./i18n/locales.ts";

export const propertyTypes = ["house", "apartment", "condo", "townhouse"] as const;
export const timeSlots = ["morning", "afternoon", "evening"] as const;

export const photoSchema = z.object({
  src: z.string(),
  alt: z.string(),
  credit: z.string(),
  license: z.string(),
  sourceUrl: z.string(),
});
export type Photo = z.infer<typeof photoSchema>;

/** Photos are stored with a `{w}` width placeholder and served in these sizes. */
export const photoWidths = [500, 960] as const;
export const photoUrl = (photo: Photo, width: (typeof photoWidths)[number]) =>
  photo.src.replace("{w}", String(width));

export const listingSchema = z.object({
  id: z.string(),
  title: z.string(),
  address: z.string(),
  city: z.string(),
  price: z.number(),
  bedrooms: z.number().int(),
  bathrooms: z.number(),
  areaSqft: z.number().int(),
  yearBuilt: z.number().int(),
  propertyType: z.enum(propertyTypes),
  description: z.string(),
  features: z.array(z.string()),
  photos: z.array(photoSchema),
});
export type Listing = z.infer<typeof listingSchema>;

export const idSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[\w-]+$/, "Invalid id");

export const MAX_MESSAGE_CHARS = 4000;

/**
 * Body of POST /api/chat. The client sends only the newest message;
 * the server owns the history, so it cannot be forged by the browser.
 */
export const chatRequestSchema = z.object({
  chatId: idSchema,
  locale: localeSchema,
  message: z.object({
    id: idSchema,
    role: z.enum(["user", "assistant"]),
    parts: z
      .array(z.looseObject({ type: z.string() }))
      .min(1)
      .max(50),
  }),
});
export type ChatRequest = z.infer<typeof chatRequestSchema>;

export const feedbackRequestSchema = z.object({
  chatId: idSchema,
  messageId: idSchema,
  rating: z.enum(["up", "down"]),
  comment: z.string().trim().max(1000).optional(),
});
export type FeedbackRequest = z.infer<typeof feedbackRequestSchema>;

export const chatSummarySchema = z.object({
  id: idSchema,
  title: z.string(),
  updatedAt: z.number(),
});
export type ChatSummary = z.infer<typeof chatSummarySchema>;
