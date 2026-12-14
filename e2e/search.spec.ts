import { expect, searchAustin, test, waitForReply } from "./support.ts";

test("a suggestion searches homes and shows photo cards with a summary", async ({ page }) => {
  await searchAustin(page);

  const carousel = page.getByRole("region", { name: "Homes found" });
  await expect(carousel).toBeVisible();
  await expect(page.getByText(/\$\d{3},\d{3}/).first()).toBeVisible();
  const credit = page.getByRole("link", { name: /CC BY/ }).first();
  await expect(credit).toHaveAttribute("href", /wikimedia/);
  // axe can't judge text over photos: the credit must stay white on its dark pill in both themes.
  await expect(credit).toHaveCSS("color", "rgb(255, 255, 255)");
  await expect(page.getByText(/Here are the homes that fit/)).toBeVisible();

  const next = page.getByRole("button", { name: "More homes" });
  await next.click();
  await expect(page.getByRole("button", { name: "Previous homes" })).toBeEnabled();
});

test("listing details open with a photo gallery, description and actions", async ({ page }) => {
  await searchAustin(page);
  const firstTitle = (await page.getByRole("heading", { level: 3 }).first().innerText()).trim();

  await page
    .getByRole("button", { name: /^View details for/ })
    .first()
    .click();
  const dialog = page.getByRole("dialog", { name: firstTitle });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("img")).toHaveCount(3);
  await expect(dialog.getByText("Features")).toBeVisible();

  await dialog.getByRole("button", { name: "More homes" }).click();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("an impossible search explains which filter was loosened", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /4-bedroom house in Denver/ }).click();
  await waitForReply(page);
  await expect(page.getByRole("note").filter({ hasText: /No exact match/ })).toBeVisible();
});

test("estimate payment from a card opens an adjustable mortgage estimate", async ({ page }) => {
  await searchAustin(page);
  await page.getByRole("button", { name: "Estimate payment" }).first().click();
  await waitForReply(page);

  const slider = page.getByRole("slider", { name: "Down payment" });
  await expect(slider).toBeVisible();
  const monthly = page.getByText(/per month/).locator("xpath=..");
  const before = await monthly.innerText();
  await slider.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(monthly).not.toHaveText(before);
  await expect(page.getByText(/^22% · /)).toBeVisible();
});

test("knowledge answers cite expandable sources", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /closing costs/ }).click();
  await waitForReply(page);

  const sources = page.getByRole("button", { name: /Sources \(\d\)/ });
  await sources.click();
  await expect(sources).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText(/Closing costs usually run/)).toBeVisible();
});
