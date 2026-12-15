import { AxeBuilder } from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, searchAustin, test, waitForReply } from "./support.ts";

async function expectReadable(page: Page, open?: () => Promise<void>) {
  for (const scheme of ["Light", "Dark"] as const) {
    await page.getByRole("radio", { name: scheme }).click();
    await open?.();
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(
      violations.map((v) => `${scheme}: ${v.id} ${v.nodes.map((n) => n.target).join(", ")}`),
    ).toEqual([]);
    if (open) await page.keyboard.press("Escape");
  }
}

test("theme choice applies and survives a reload", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("radio", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-color-scheme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-color-scheme", "dark");
  await expect(page.getByRole("radio", { name: "Dark" })).toBeChecked();
});

test("Spanish translates the interface and Arabic switches to right-to-left", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("combobox", { name: "Language" }).click();
  await page.getByRole("option", { name: "Español" }).click();
  await expect(page.getByRole("heading", { name: "Encuentra tu próximo hogar" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "es");

  await page.getByRole("combobox", { name: "Idioma" }).click();
  await page.getByRole("option", { name: "العربية" }).click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});

test("empty state meets WCAG AA in light and dark", async ({ page }) => {
  await page.goto("/");
  await expectReadable(page);
});

test("results, widgets and history meet WCAG AA in light and dark", async ({ page }) => {
  await searchAustin(page);
  await page.getByRole("button", { name: "Estimate payment" }).first().click();
  await waitForReply(page);
  await expectReadable(page);

  await expectReadable(page, async () => {
    await page.getByRole("button", { name: "Your chats" }).click();
    await expect(page.getByRole("dialog", { name: "Your chats" })).toBeVisible();
  });
});

test("empty state looks right in light and dark", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("radio", { name: "Light" }).click();
  await expect(page).toHaveScreenshot("empty-light.png");
  await page.getByRole("radio", { name: "Dark" }).click();
  await expect(page).toHaveScreenshot("empty-dark.png");
});
