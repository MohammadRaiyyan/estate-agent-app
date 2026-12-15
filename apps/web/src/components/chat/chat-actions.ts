import type { Listing } from "@estate/shared/schemas";
import { createContext } from "solid-js";

export type ChatActions = {
  sendText: (text: string) => void;
  respondToApproval: (approvalId: string, approved: boolean) => void;
  findListing: (listingId: string) => Listing | undefined;
};

export const ChatActionsContext = createContext<ChatActions>();
