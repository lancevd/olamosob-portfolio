import { expect as baseExpect } from "@playwright/test";
const expect = baseExpect.configure({ timeout: 15000 });

// Called only by the temporary MongoDB production test server.
export async function checkInbox(page, browser, origin) {
  if (!origin.startsWith("http://127.0.0.1:") || !origin.endsWith(":" + new URL(origin).port)) {
    throw new Error("Use the local isolated admin check.");
  }
  const visitor = await browser.newPage({ baseURL: origin });
  const button = name => page.getByRole("button", { name, exact: true });
  const link = name => page.getByRole("link", { name, exact: true });
  const email = "inbox+check@example.org";
  const text = "Checking the contact form and inbox.\nA second line with <b>plain text</b>.";
  try {
    expect((await visitor.request.get("/api/admin/messages")).status()).toBe(401);
    await visitor.goto("/contact");
    if (await visitor.locator(".cookie-banner").count()) await visitor.getByText("Decline", { exact: true }).click();
    await visitor.getByLabel("Name", { exact: true }).fill("Inbox Check");
    await visitor.getByLabel("Email", { exact: true }).fill(email);
    await visitor.getByLabel("Message", { exact: true }).fill(text);
    await visitor.getByRole("button", { name: "Send message" }).click();
    await expect(visitor.getByText("Thanks, your message was received.")).toBeVisible();
    await page.goto("/dashboard");
    await expect(page.getByText("Inbox Check")).toBeVisible();
    await expect(page.locator(".desk-stats a").last().locator("strong")).toHaveText("1");
    await page.locator(".desk-stats a").last().click();
    await expect(page.locator(".mail-filters [aria-current]")).toHaveText("Unread");
    await page.getByRole("searchbox").fill("second line");
    await button("Search").click();
    await expect(page.locator(".mail-item")).toHaveCount(1);
    expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
    await page.locator(".mail-item").click();
    await expect(page.locator(".mail-copy")).toHaveText(text);
    await expect(page.locator(".mail-detail time")).toContainText("WAT");
    const privateUrl = page.url();
    expect((await visitor.request.get(privateUrl, { maxRedirects: 0 })).status()).toBe(307);
    const reply = link("Reply by email");
    await expect(reply).toHaveAttribute("href", "mailto:inbox%2Bcheck@example.org?subject=Re%3A%20Your%20portfolio%20inquiry");
    // Intercept the intent before the OS can launch an external mail client.
    await reply.evaluate(anchor => anchor.addEventListener("click", event => {
      event.preventDefault();
      anchor.dataset.intent = anchor.protocol;
    }, { once: true }));
    await reply.click();
    await expect(reply).toHaveAttribute("data-intent", "mailto:");
    await button("Mark as read").click();
    await expect(button("Mark as unread")).toBeVisible();
    await link("Back to messages").click();
    await expect(page.getByText("No matching messages")).toBeVisible();
    await link("Read").click();
    await page.locator(".mail-item").click();
    await button("Mark as unread").click();
    await expect(button("Mark as read")).toBeVisible();
    await button("Archive").click();
    await expect(button("Restore to inbox")).toBeVisible();
    await page.goto("/dashboard");
    await expect(page.getByText("Inbox Check")).toHaveCount(0);
    await expect(page.locator(".desk-stats a").last().locator("strong")).toHaveText("0");
    await page.goto("/dashboard/messages?status=archived");
    await page.locator(".mail-item").click();
    await button("Restore to inbox").click();
    await expect(button("Archive")).toBeVisible();
    await button("Delete").click();
    await expect(page.getByText("Message deleted.")).toBeVisible();
    const result = await page.request.get("/api/admin/messages");
    expect(await result.json()).toMatchObject({ total: 0, unread: 0 });
    await page.goto("/dashboard/messages");
    await expect(page.getByText("Your inbox is empty")).toBeVisible();
    console.log("Contact to inbox, privacy, search, status changes, mailto intent and deletion passed");
  } finally { await visitor.close(); }
}
