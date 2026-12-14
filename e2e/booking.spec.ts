import { expect, lastMessage, searchAustin, send, test, waitForReply } from "./support.ts";

test("book a viewing end to end: ask, propose, confirm", async ({ page }) => {
  await searchAustin(page);
  const title = (await page.getByRole("heading", { level: 3 }).first().innerText()).trim();

  await page.getByRole("button", { name: "Book a viewing" }).first().click();
  await waitForReply(page);
  await expect(lastMessage(page)).toContainText("What's your name");

  await send(page, "I'm Sam Lee, Saturday morning works");
  const card = page
    .getByText("Confirm your viewing")
    .locator("xpath=ancestor::div[contains(@class,'rounded-2xl')][1]");
  await expect(card).toContainText(title);
  await expect(card).toContainText("Sam");
  await expect(card).toContainText("Morning");

  await page.getByRole("button", { name: "Confirm booking" }).click();
  await expect(page.getByText(`Viewing booked: ${title}`)).toBeVisible();
  await expect(page.getByText("Your viewing is booked.")).toBeVisible();
});

test("declining a proposed viewing books nothing", async ({ page }) => {
  await searchAustin(page);
  await page.getByRole("button", { name: "Book a viewing" }).first().click();
  await waitForReply(page);
  await send(page, "I'm Sam Lee");

  await page.getByRole("button", { name: "Decline" }).click();
  await expect(page.getByText("Booking declined.")).toBeVisible();
  await expect(page.getByText("No problem, I won't book it.")).toBeVisible();
  await expect(page.getByText(/Viewing booked/)).toHaveCount(0);
});
