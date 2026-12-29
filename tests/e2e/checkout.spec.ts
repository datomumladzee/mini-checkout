import { expect, test } from "@playwright/test";

test("a customer finds a product, changes the quantity and orders it", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Add to cart: Desk Lamp" }).click();
  await expect(page.getByText("✓ Added")).toBeVisible();
  await expect(
    page.getByRole("status").filter({ hasText: "Desk Lamp added. 1 in cart." }),
  ).toBeAttached();
  await page.getByRole("link", { name: "Cart 1 items" }).click();

  const summary = page.getByRole("region", { name: "Order summary" });
  await expect(summary).toContainText("Total$55.00");
  await expect(summary).toContainText("Add $50.00 more for free shipping.");

  await page
    .getByRole("button", { name: "Increase quantity of Desk Lamp" })
    .click();
  await expect(summary).toContainText("ShippingFree");
  await expect(summary).not.toContainText("more for free shipping");
  await expect(summary).toContainText("Total$100.00");

  // The cart is saved in the browser, so a reload must not lose it.
  await page.reload();
  await expect(summary).toContainText("Total$100.00");

  await page.getByRole("link", { name: "Go to checkout" }).click();
  await page.getByLabel("Full name").fill("Ana Smith");
  await page.getByLabel("Email").fill("ana@example.com");
  await page.getByRole("button", { name: "Place order" }).click();

  await expect(
    page.getByRole("heading", { name: "Order confirmed" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/orders\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("listitem")).toContainText("Desk Lamp2 × $50.00");
  await expect(page.getByRole("main")).toContainText("Total$100.00");
  // The cart is empty again: the link has no number.
  await expect(
    page.getByRole("link", { name: "Cart", exact: true }),
  ).toBeVisible();
});
