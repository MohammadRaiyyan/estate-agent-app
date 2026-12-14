import { test as base, expect, type Page } from "@playwright/test";

// Every test also fails on uncaught errors and Content Security Policy violations.
export const test = base.extend<{ cleanConsole: void }>({
  cleanConsole: [
    async ({ page }, use) => {
      const problems: string[] = [];
      page.on("pageerror", (error) => problems.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error" || /Content Security Policy/.test(message.text())) {
          problems.push(message.text());
        }
      });
      await use();
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export const composer = (page: Page) => page.getByRole("textbox", { name: /Ask about/ });

export async function waitForReply(page: Page) {
  await expect(page.getByRole("button", { name: "Send", exact: true })).toBeVisible({
    timeout: 15_000,
  });
}

export async function send(page: Page, text: string) {
  await composer(page).fill(text);
  await page.keyboard.press("Enter");
  await waitForReply(page);
}

export const lastMessage = (page: Page) => page.locator('[role="log"] article').last();

export async function searchAustin(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: /family homes in Austin/ }).click();
  await waitForReply(page);
  await expect(page.getByRole("button", { name: /^View details for/ }).first()).toBeVisible();
}
