import { expect, searchAustin, test } from "./support.ts";

test("phone layout keeps every control reachable without horizontal scrolling", async ({
  page,
}) => {
  await searchAustin(page);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  await expect(page.getByRole("button", { name: "New chat" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Your chats" })).toBeVisible();
  await expect(page.getByRole("radiogroup", { name: "Appearance" })).toBeVisible();

  await page.getByRole("button", { name: "Your chats" }).click();
  await expect(page.getByRole("dialog", { name: "Your chats" })).toBeVisible();
});
