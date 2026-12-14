/**
 * Every tool widget, in every state, rendered the way the chat renders it:
 * as a part of an assistant message.
 */
import type { AgentPart } from "@estate/shared/messages";
import { calculateMortgage } from "@estate/shared/mortgage";
import type { Listing } from "@estate/shared/schemas";
import { screen, within } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Message } from "../chat/message.tsx";
import { assistantMessage } from "../../testing/fake-api.ts";
import { renderWithChat } from "../../testing/render.tsx";
import type { ChatActions } from "../chat/chat-actions.ts";

function renderPart(part: AgentPart, actions?: Partial<ChatActions>) {
  const message = assistantMessage("a1", [part]);
  return renderWithChat(() => <Message message={message} chatId="c1" isStreaming />, actions);
}

const call = { toolCallId: "call-1" } as const;

const photo = (n: number) => ({
  src: `https://upload.wikimedia.org/thumb/${n}/{w}px-home.jpg`,
  alt: `Room ${n}`,
  credit: "Jane Doe",
  license: "CC BY 4.0",
  sourceUrl: `https://commons.wikimedia.org/wiki/File:${n}.jpg`,
});

const listing: Listing = {
  id: "austin-1",
  title: "Sunny Craftsman",
  address: "Oak St, Mueller",
  city: "Austin",
  price: 525_000,
  bedrooms: 3,
  bathrooms: 2,
  areaSqft: 1850,
  yearBuilt: 2004,
  propertyType: "house",
  description: "Bright and calm.",
  features: ["Garden", "Garage", "Solar", "Pool"],
  photos: [photo(1), photo(2), photo(3)],
};

describe("shared tool lifecycle", () => {
  it.each([
    ["tool-searchListings", "Searching listings…"],
    ["tool-calculateMortgage", "Calculating…"],
    ["tool-searchKnowledge", "Checking the knowledge base…"],
    ["tool-scheduleViewing", "Preparing booking…"],
  ] as const)("shows a labelled skeleton while %s runs", (type, label) => {
    renderPart({ type, ...call, state: "input-streaming", input: undefined } as AgentPart);
    expect(screen.getByRole("status", { name: label })).toBeTruthy();
  });

  it("shows the tool's error", () => {
    renderPart({
      type: "tool-searchListings",
      ...call,
      state: "output-error",
      input: { query: "x", limit: 4 },
      errorText: "database offline",
    });
    expect(screen.getByRole("alert").textContent).toBe("This step failed: database offline");
  });
});

const listingsPart = (
  listings: Listing[],
  relaxed: ("propertyType" | "minBedrooms" | "maxPrice")[] = [],
): AgentPart => ({
  type: "tool-searchListings",
  ...call,
  state: "output-available",
  input: { query: "family home", limit: 4 },
  output: { listings, relaxed },
});

const card = () =>
  within(screen.getByRole("heading", { name: "Sunny Craftsman" }).closest("div.rounded-2xl")!);

describe("ListingsWidget", () => {
  it("shows each home's photo, credit and key facts", () => {
    renderPart(listingsPart([listing]));

    expect(screen.getByRole("region", { name: "Homes found" })).toBeTruthy();
    expect(card().getByText("$525,000")).toBeTruthy();
    expect(card().getByText("House")).toBeTruthy();
    expect(card().getByText("3 bed")).toBeTruthy();
    expect(card().getByText("2 bath")).toBeTruthy();
    expect(card().getByText("1,850 sq ft")).toBeTruthy();
    expect(card().getByText("Built 2004 · Garden · Garage")).toBeTruthy();
    expect(card().getByRole("img", { name: "Room 1" }).getAttribute("srcset")).toContain(
      "500px-home.jpg 500w",
    );
    expect(card().getByRole("link", { name: "Jane Doe · CC BY 4.0" }).getAttribute("href")).toBe(
      photo(1).sourceUrl,
    );
  });

  it("asks the agent to book or estimate a payment for a home", async () => {
    const sendText = vi.fn<ChatActions["sendText"]>();
    renderPart(listingsPart([listing]), { sendText });

    await userEvent.click(card().getByRole("button", { name: "Book a viewing" }));
    expect(sendText).toHaveBeenLastCalledWith(
      'I\'d like to book a viewing for "Sunny Craftsman" (listing austin-1).',
    );
    await userEvent.click(card().getByRole("button", { name: "Estimate payment" }));
    expect(sendText).toHaveBeenLastCalledWith(
      'What would the monthly payment be for "Sunny Craftsman" at $525,000?',
    );
  });

  it("opens the full details with every photo and the description", async () => {
    const sendText = vi.fn<ChatActions["sendText"]>();
    renderPart(listingsPart([listing]), { sendText });

    await userEvent.click(screen.getByRole("button", { name: "View details for Sunny Craftsman" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Sunny Craftsman" }));
    expect(dialog.getByText("Bright and calm.")).toBeTruthy();
    expect(dialog.getByText("Pool")).toBeTruthy();
    expect(dialog.getAllByRole("img", { hidden: true })).toHaveLength(3);

    await userEvent.click(dialog.getByRole("button", { name: "Book a viewing" }));
    expect(sendText).toHaveBeenCalledWith(
      'I\'d like to book a viewing for "Sunny Craftsman" (listing austin-1).',
    );
  });

  it("says which filters were loosened when nothing matched exactly", () => {
    renderPart(listingsPart([listing], ["propertyType", "minBedrooms"]));
    expect(screen.getByRole("note").textContent).toBe(
      "No exact match — loosened home type and bedrooms",
    );
  });

  it("suggests widening the search when nothing matches", () => {
    renderPart(listingsPart([]));
    expect(screen.getByText(/No homes match/)).toBeTruthy();
  });
});

const mortgageHeadline = () => screen.getByText(/per month/).parentElement!.textContent;

describe("MortgageWidget", () => {
  const loan = { price: 500_000, annualRatePercent: 6.5, years: 30 };
  const monthly = (percent: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(calculateMortgage({ ...loan, downPaymentPercent: percent }).monthlyPayment);

  it("starts from the agent's numbers and recalculates as the down payment changes", async () => {
    renderPart({
      type: "tool-calculateMortgage",
      ...call,
      state: "output-available",
      input: { price: 500_000 },
      output: calculateMortgage({ ...loan, downPaymentPercent: 20 }),
    });

    const slider = screen.getByRole("slider", { name: "Down payment" });
    expect(slider.getAttribute("aria-valuenow") ?? (slider as HTMLInputElement).value).toBe("20");
    expect(screen.getByText("20% · $100,000")).toBeTruthy();
    expect(mortgageHeadline()).toContain(monthly(20));

    slider.focus();
    await userEvent.keyboard("{PageUp}{PageUp}");
    const percent = Number(/(\d+)%/.exec(screen.getByText(/% · \$/).textContent!)![1]);
    expect(percent).toBeGreaterThan(20);
    expect(mortgageHeadline()).toContain(monthly(percent));
  });
});

describe("SourcesWidget", () => {
  it("lists the knowledge documents the answer used, on demand", async () => {
    renderPart({
      type: "tool-searchKnowledge",
      ...call,
      state: "output-available",
      input: { question: "closing costs?" },
      output: { sources: [{ id: "k1", title: "Closing costs", content: "Usually 2–5%." }] },
    });
    const toggle = screen.getByRole("button", { name: "Sources (1)" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");

    await userEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(await screen.findByText("Closing costs")).toBeTruthy();
    expect(screen.getByText("Usually 2–5%.")).toBeTruthy();
  });
});

describe("BookingWidget", () => {
  const input = {
    listingId: "austin-1",
    date: "2030-02-20",
    timeSlot: "morning",
    contactName: "Sam",
  } as const;
  const approval = { id: "approval-1" };
  const proposal = {
    type: "tool-scheduleViewing",
    ...call,
    state: "approval-requested",
    input,
    approval,
  } as const;

  it("asks the buyer to confirm or decline", async () => {
    const respondToApproval = vi.fn<ChatActions["respondToApproval"]>();
    renderPart(proposal, { respondToApproval });

    expect(screen.getByText("Confirm your viewing")).toBeTruthy();
    expect(screen.getByText("Check the details, then confirm.")).toBeTruthy();
    expect(screen.getByText("Wed, Feb 20, 2030 · Morning")).toBeTruthy();
    expect(screen.getByText("Sam")).toBeTruthy();
    expect(screen.getByText("austin-1")).toBeTruthy();

    await userEvent.click(screen.getByRole("button", { name: "Decline" }));
    expect(respondToApproval).toHaveBeenLastCalledWith("approval-1", false);
    const confirm = screen.getByRole("button", { name: "Confirm booking" });
    expect(confirm.dataset.agentConfirm).toBeTruthy();
    await userEvent.click(confirm);
    expect(respondToApproval).toHaveBeenLastCalledWith("approval-1", true);
  });

  it("names the home instead of its id when the search is in the conversation", () => {
    renderPart(proposal, { findListing: (id) => (id === listing.id ? listing : undefined) });
    expect(screen.getByText("Sunny Craftsman")).toBeTruthy();
    expect(screen.getByText("Oak St, Mueller, Austin · $525,000")).toBeTruthy();
    expect(screen.queryByText("austin-1")).toBeNull();
  });

  it("waits for the agent once approved", () => {
    renderPart({
      type: "tool-scheduleViewing",
      ...call,
      state: "approval-responded",
      input,
      approval: { ...approval, approved: true },
    });
    expect(screen.getByRole("status", { name: "Waiting for the agent…" })).toBeTruthy();
  });

  it.each(["approval-responded", "output-denied"] as const)(
    "shows a declined booking (%s)",
    (state) => {
      renderPart({
        type: "tool-scheduleViewing",
        ...call,
        state,
        input,
        approval: { ...approval, approved: false },
      } as AgentPart);
      expect(screen.getByText("Booking declined.")).toBeTruthy();
    },
  );

  it("confirms a booked viewing", () => {
    renderPart({
      type: "tool-scheduleViewing",
      ...call,
      state: "output-available",
      input,
      approval: { ...approval, approved: true },
      output: {
        bookingId: "b1",
        listingTitle: "Sunny Craftsman",
        date: "2030-02-20",
        timeSlot: "evening",
      },
    });
    expect(
      screen.getByText("Viewing booked: Sunny Craftsman, Wed, Feb 20, 2030 (Evening)."),
    ).toBeTruthy();
  });

  it("shows why a booking failed", () => {
    renderPart({
      type: "tool-scheduleViewing",
      ...call,
      state: "output-error",
      input,
      approval: { ...approval, approved: true },
      errorText: "slot taken",
    });
    expect(screen.getByText("This step failed: slot taken")).toBeTruthy();
  });
});
