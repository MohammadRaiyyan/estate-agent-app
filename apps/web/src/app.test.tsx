/**
 * End-to-end tests of the web app against a fake API. Every scenario is
 * captured with @solidjs/diagnostics and must be free of Solid diagnostics.
 */
import { screen, waitFor, within } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "./app.tsx";
import {
  assistantMessage,
  installFakeApi,
  openReply,
  textReply,
  userMessage,
} from "./testing/fake-api.ts";
import { renderUI } from "./testing/render.tsx";
import { scenario } from "./testing/scenario.ts";

const user = () => userEvent.setup();
const composer = () => screen.getByRole("textbox", { name: /Ask about homes/ });
const sentMessages = (api: ReturnType<typeof installFakeApi>) =>
  api.calls.filter((call) => call.method === "POST" && call.path === "/api/chat");

const searchResult = assistantMessage("a0", [
  {
    type: "tool-searchListings",
    toolCallId: "search-1",
    state: "output-available",
    input: { query: "homes", limit: 4 },
    output: {
      relaxed: [],
      listings: [
        {
          id: "lst-1",
          title: "Sunny Craftsman",
          address: "Oak St",
          city: "Austin",
          price: 525_000,
          bedrooms: 3,
          bathrooms: 2,
          areaSqft: 1850,
          yearBuilt: 2004,
          propertyType: "house",
          description: "Bright.",
          features: ["Garden"],
          photos: [],
        },
      ],
    },
  },
]);

describe("App", () => {
  it("starts with suggestions, sends one and streams the reply", async () => {
    const api = installFakeApi({ replies: [textReply("Here are **three** homes.")] });

    await scenario("send-suggestion", async () => {
      renderUI(() => <App />);
      await user().click(await screen.findByRole("button", { name: /family homes in Austin/ }));
      await screen.findByText("three");
    });

    const [request] = sentMessages(api);
    expect(request?.body).toMatchObject({
      locale: "en",
      chatId: localStorage.getItem("haven.chatId"),
      message: { role: "user", parts: [{ type: "text", text: expect.stringMatching(/Austin/) }] },
    });
  });

  it("rates an answer for this conversation", async () => {
    const api = installFakeApi({ replies: [textReply("Here you go.", "answer-1")] });

    await scenario("rate-answer", async () => {
      renderUI(() => <App />);
      await user().type(await screen.findByRole("textbox"), "Hi{Enter}");
      await user().click(await screen.findByRole("button", { name: "Helpful" }));
      await screen.findByText("Thanks for your feedback!");
    });

    const feedback = api.calls.find((call) => call.path === "/api/feedback");
    expect(feedback?.body).toEqual({
      chatId: localStorage.getItem("haven.chatId"),
      messageId: "answer-1",
      rating: "up",
    });
  });

  it("is ready to type as soon as it opens", async () => {
    installFakeApi();
    renderUI(() => <App />);
    await waitFor(() => expect(document.activeElement).toBe(composer()));
  });

  it("restores the saved conversation", async () => {
    localStorage.setItem("haven.chatId", "saved-chat");
    installFakeApi({
      history: {
        "saved-chat": [
          userMessage("u1", "Hello"),
          assistantMessage("a1", [{ type: "text", text: "Welcome back!" }]),
        ],
      },
    });

    await scenario("restore-history", async () => {
      renderUI(() => <App />);
      await screen.findByText("Welcome back!");
    });
    expect(screen.getByText("Hello")).toBeTruthy();
  });

  it("explains a failed history load and recovers with retry", async () => {
    localStorage.setItem("haven.chatId", "returning-chat");
    const api = installFakeApi({ historyStatus: 500 });

    await scenario("history-error", async () => {
      renderUI(() => <App />);
      await screen.findByText("We couldn't load this conversation.");

      api.state.historyStatus = 200;
      await user().click(screen.getByRole("button", { name: "Try again" }));
      await screen.findByText("Find a home that fits your life");
    });
    expect(api.calls.filter((call) => call.path.startsWith("/api/chat/"))).toHaveLength(2);
  });

  it("starts a new chat from the error screen", async () => {
    localStorage.setItem("haven.chatId", "someone-elses-chat");
    installFakeApi({ historyStatus: 404 });
    renderUI(() => <App />);
    const before = localStorage.getItem("haven.chatId");

    await screen.findByText("We couldn't load this conversation.");
    const [, newChat] = screen.getAllByRole("button", { name: "New chat" });
    await user().click(newChat!);

    await waitFor(() => expect(localStorage.getItem("haven.chatId")).not.toBe(before));
  });

  it("starts a fresh chat with the New chat button", async () => {
    const api = installFakeApi({ replies: [textReply("First answer")] });

    await scenario("new-chat", async () => {
      renderUI(() => <App />);
      await user().type(await screen.findByRole("textbox"), "Hi{Enter}");
      await screen.findByText("First answer");

      await user().click(screen.getByRole("button", { name: "New chat" }));
      await screen.findByText("Find a home that fits your life");
    });

    // Both chats were created here, so neither needed a history request.
    expect(api.calls.filter((call) => call.path.startsWith("/api/chat/"))).toHaveLength(0);
    expect(screen.queryByText("First answer")).toBeNull();
  });

  it("switches language, direction and the language sent to the agent", async () => {
    const api = installFakeApi();

    await scenario("switch-language", async () => {
      renderUI(() => <App />);
      await user().click(await screen.findByRole("combobox", { name: "Language" }));
      await user().click(await screen.findByRole("option", { name: "العربية" }));
      await screen.findByText("اعثر على منزلك القادم");
    });

    expect(document.documentElement.dir).toBe("rtl");
    expect(document.documentElement.lang).toBe("ar");
    expect(localStorage.getItem("haven.locale")).toBe("ar");

    await user().type(screen.getByRole("textbox"), "مرحبا{Enter}");
    await waitFor(() => expect(sentMessages(api)[0]?.body).toMatchObject({ locale: "ar" }));
  });

  it("only sends real text, and Shift+Enter adds a new line", async () => {
    const api = installFakeApi();
    renderUI(() => <App />);
    const input = await screen.findByRole("textbox");

    expect((screen.getByRole("button", { name: "Send" }) as HTMLButtonElement).disabled).toBe(true);
    await user().type(input, "   {Enter}");
    await user().type(input, "line one{Shift>}{Enter}{/Shift}line two");
    expect(sentMessages(api)).toHaveLength(0);
    expect((input as HTMLTextAreaElement).value).toBe("   line one\nline two");

    await user().click(screen.getByRole("button", { name: "Send" }));
    await waitFor(() => expect(sentMessages(api)).toHaveLength(1));
    expect((input as HTMLTextAreaElement).value).toBe("");
  });

  it("can stop a streaming answer", async () => {
    const reply = openReply("Still typing");
    installFakeApi({ replies: [reply.stream] });

    await scenario("stop-streaming", async () => {
      renderUI(() => <App />);
      await user().type(await screen.findByRole("textbox"), "Tell me everything{Enter}");
      await screen.findByText("Still typing");

      await user().click(screen.getByRole("button", { name: "Stop" }));
      await screen.findByRole("button", { name: "Send" });
    });
    expect(screen.queryByRole("button", { name: "Stop" })).toBeNull();
  });

  it("shows a thinking state until the first words arrive", async () => {
    const reply = openReply("Done thinking");
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const api = installFakeApi({ replies: [reply.stream] });
    const respond = api.fetchMock.getMockImplementation()!;
    api.fetchMock.mockImplementation(async (input, init) => {
      if (init?.method === "POST") await gate;
      return respond(input, init);
    });

    renderUI(() => <App />);
    await user().type(await screen.findByRole("textbox"), "Hi{Enter}");
    await screen.findByText("Thinking…");

    release();
    await screen.findByText("Done thinking");
    expect(screen.queryByText("Thinking…")).toBeNull();
    reply.finish();
    await screen.findByRole("button", { name: "Helpful" });
  });

  it("shows request errors and retries", async () => {
    const api = installFakeApi({ replies: [{ status: 500 }, textReply("Recovered")] });

    await scenario("retry-after-error", async () => {
      renderUI(() => <App />);
      await user().type(await screen.findByRole("textbox"), "Hi{Enter}");
      await screen.findByText("Something went wrong.");

      await user().click(screen.getByRole("button", { name: "Try again" }));
      await screen.findByText("Recovered");
    });
    expect(sentMessages(api)).toHaveLength(2);
  });

  it("books a viewing only after the user confirms it", async () => {
    localStorage.setItem("haven.chatId", "booking-chat");
    const booking = {
      listingId: "lst-1",
      date: "2031-05-02",
      timeSlot: "morning",
      contactName: "Sam",
    };
    const api = installFakeApi({
      history: { "booking-chat": [userMessage("u0", "Homes in Austin"), searchResult] },
      replies: [
        [
          { type: "start", messageId: "a1" },
          {
            type: "tool-input-available",
            toolCallId: "call-1",
            toolName: "scheduleViewing",
            input: booking,
          },
          { type: "tool-approval-request", approvalId: "ap-1", toolCallId: "call-1" },
          { type: "finish" },
        ],
        [
          { type: "start", messageId: "a1" },
          {
            type: "tool-output-available",
            toolCallId: "call-1",
            output: {
              bookingId: "b1",
              listingTitle: "Sunny Craftsman",
              date: booking.date,
              timeSlot: "morning",
            },
          },
          { type: "finish" },
        ],
      ],
    });

    await scenario("approve-booking", async () => {
      renderUI(() => <App />);
      await user().type(await screen.findByRole("textbox"), "Book it{Enter}");
      const confirm = await screen.findByRole("button", { name: "Confirm booking" });
      expect(screen.getAllByText("Sunny Craftsman").length).toBeGreaterThan(1);
      await user().click(confirm);
      await screen.findByText(/Viewing booked: Sunny Craftsman/);
    });

    const continuation = sentMessages(api)[1]?.body as {
      message: { role: string; parts: unknown[] };
    };
    expect(continuation.message.role).toBe("assistant");
    expect(continuation.message.parts).toContainEqual(
      expect.objectContaining({
        state: "approval-responded",
        approval: expect.objectContaining({ approved: true }),
      }),
    );
  });

  it("switches between light, dark and automatic appearance", async () => {
    installFakeApi();
    renderUI(() => <App />);

    await user().click(await screen.findByRole("radio", { name: "Dark" }));
    await waitFor(() => expect(document.documentElement.dataset.colorScheme).toBe("dark"));
    await user().click(screen.getByRole("radio", { name: "Auto" }));
    await waitFor(() => expect(document.documentElement.dataset.colorScheme).toBe("system"));
  });
});

async function openHistory() {
  await user().click(await screen.findByRole("button", { name: "Your chats" }));
  return screen.findByRole("dialog", { name: "Your chats" });
}

describe("Chat history", () => {
  const chats = [
    { id: "chat-today", title: "Homes in Denver", updatedAt: Date.now() },
    { id: "chat-old", title: "Closing costs", updatedAt: Date.now() - 86_400_000 },
  ];

  it("reopens a past conversation", async () => {
    localStorage.setItem("haven.chatId", "chat-today");
    const api = installFakeApi({
      chats,
      history: {
        "chat-today": [userMessage("u1", "Homes in Denver")],
        "chat-old": [
          userMessage("u1", "Closing costs"),
          assistantMessage("a1", [{ type: "text", text: "Usually 2–5%." }]),
        ],
      },
    });

    await scenario("reopen-chat", async () => {
      renderUI(() => <App />);
      await screen.findByText("Homes in Denver", { selector: "p" });
      const drawer = await openHistory();
      const current = await within(drawer).findByRole("button", { name: /^Homes in Denver/ });
      expect(current.getAttribute("aria-current")).toBe("page");

      await user().click(within(drawer).getByRole("button", { name: /^Closing costs/ }));
      await screen.findByText("Usually 2–5%.");
    });
    expect(localStorage.getItem("haven.chatId")).toBe("chat-old");
    expect(api.calls.some((call) => call.path === "/api/chat/chat-old")).toBe(true);
  });

  it("deletes a chat, and starts fresh when it was the open one", async () => {
    localStorage.setItem("haven.chatId", "chat-today");
    const api = installFakeApi({
      chats,
      history: { "chat-today": [userMessage("u1", "Homes in Denver")] },
    });
    renderUI(() => <App />);
    const drawer = await openHistory();

    await user().click(
      await within(drawer).findByRole("button", { name: "Delete chat: Homes in Denver" }),
    );
    await waitFor(() =>
      expect(within(drawer).queryByRole("button", { name: /^Homes in Denver/ })).toBeNull(),
    );
    expect(api.calls).toContainEqual({
      method: "DELETE",
      path: "/api/chat/chat-today",
      body: undefined,
    });
    await waitFor(() => expect(localStorage.getItem("haven.chatId")).not.toBe("chat-today"));
    expect(within(drawer).getByRole("button", { name: /^Closing costs/ })).toBeTruthy();
  });

  it("puts a chat back when deleting it fails", async () => {
    installFakeApi({ chats, deleteStatus: 500 });
    renderUI(() => <App />);
    const drawer = await openHistory();

    await user().click(
      await within(drawer).findByRole("button", { name: "Delete chat: Closing costs" }),
    );
    await waitFor(() =>
      expect(within(drawer).getByRole("button", { name: /^Closing costs/ })).toBeTruthy(),
    );
  });

  it("shows a skeleton while chats load, and recovers from a failed load", async () => {
    const api = installFakeApi({ chats, chatsStatus: 500 });
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const respond = api.fetchMock.getMockImplementation()!;
    api.fetchMock.mockImplementation(async (input, init) => {
      if (input === "/api/chat" && !init?.method) await gate;
      return respond(input, init);
    });
    renderUI(() => <App />);
    const drawer = await openHistory();
    expect(within(drawer).getByRole("status", { name: "Loading your chats…" })).toBeTruthy();

    release();
    await within(drawer).findByText("Couldn't load your chats.");

    api.state.chatsStatus = 200;
    await user().click(within(drawer).getByRole("button", { name: "Try again" }));
    await within(drawer).findByRole("button", { name: /^Closing costs/ });
  });

  it("explains an empty history and starts a new chat from it", async () => {
    installFakeApi();
    renderUI(() => <App />);
    const drawer = await openHistory();
    await within(drawer).findByText(/No past chats yet/);
    const before = localStorage.getItem("haven.chatId");

    await user().click(within(drawer).getByRole("button", { name: "New chat" }));
    await waitFor(() => expect(localStorage.getItem("haven.chatId")).not.toBe(before));
  });
});
