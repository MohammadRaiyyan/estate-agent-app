import { screen, waitFor } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { toaster } from "../../lib/toaster.ts";
import { installFakeApi } from "../../testing/fake-api.ts";
import { renderWithChat } from "../../testing/render.tsx";
import { Feedback } from "./feedback.tsx";

const feedbackCalls = (api: ReturnType<typeof installFakeApi>) =>
  api.calls.filter((call) => call.path === "/api/feedback").map((call) => call.body);

const renderFeedback = () => renderWithChat(() => <Feedback chatId="c1" messageId="a1" />);
const thumbsUp = () => screen.getByRole("button", { name: "Helpful" });
const thumbsDown = () => screen.getByRole("button", { name: "Not helpful" });
const commentBox = () => screen.queryByRole("textbox", { name: /What could be better/ });

describe("Feedback", () => {
  it("saves a thumbs up and thanks the user", async () => {
    const api = installFakeApi();
    renderFeedback();

    await userEvent.click(thumbsUp());
    await screen.findByText("Thanks for your feedback!");
    expect(feedbackCalls(api)).toEqual([{ chatId: "c1", messageId: "a1", rating: "up" }]);
  });

  it("asks what could be better after a thumbs down, then saves the comment", async () => {
    const api = installFakeApi();
    renderFeedback();

    await userEvent.click(thumbsDown());
    expect(thumbsDown().getAttribute("aria-pressed")).toBe("true");
    await userEvent.type(commentBox()!, "  More photos please  ");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));

    await screen.findByText("Thanks for your feedback!");
    expect(feedbackCalls(api)).toEqual([
      { chatId: "c1", messageId: "a1", rating: "down" },
      { chatId: "c1", messageId: "a1", rating: "down", comment: "More photos please" },
    ]);
  });

  it("closes the comment form without sending, and reopens it from the thumbs down", async () => {
    const api = installFakeApi();
    renderFeedback();

    await userEvent.click(thumbsDown());
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(commentBox()).toBeNull();
    expect(thumbsDown().getAttribute("aria-pressed")).toBe("true");

    await userEvent.click(thumbsDown());
    await userEvent.type(commentBox()!, "draft{Escape}");
    expect(commentBox()).toBeNull();
    expect(feedbackCalls(api)).toHaveLength(1);
  });

  it("rolls back the optimistic choice and explains when saving fails", async () => {
    installFakeApi({ feedbackStatus: 500 });
    const toastError = vi.spyOn(toaster, "error");
    renderFeedback();

    await userEvent.click(thumbsUp());
    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith("Couldn't save your feedback. Please try again."),
    );
    await waitFor(() => expect(thumbsUp().getAttribute("aria-pressed")).toBe("false"));
  });
});
