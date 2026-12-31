
import { test, expect } from "@playwright/test";

test.describe("Outreach Assistant public demo", () => {
  test("switching recipients updates the rendered email", async ({
    page,
  }) => {
    await page.goto("/demo");

    await expect(
      page.getByRole("heading", {
        name: "Outreach Assistant",
        level: 1,
      })
    ).toBeVisible();

    const preview = page.getByRole("region", {
      name: "Rendered email preview",
    });

    await expect(preview).toContainText(
      "Acme Anvil Company"
    );

    await page.getByRole("combobox", {
      name: "Preview Recipient",
    }).selectOption("demo-002");

    await expect(preview).toContainText(
      "Sample Parking Lots"
    );

    await expect(preview).not.toContainText(
      "Acme Anvil Company"
    );
  });

  test("editing a recipient updates the preview and reset restores it", async ({
    page,
  }) => {
    await page.goto("/demo");

    const organization = page.getByRole("textbox", {
      name: "Organization for demo-001",
    });

    const preview = page.getByRole("region", {
      name: "Rendered email preview",
    });

    await organization.fill("Raccoon Industries");

    await expect(organization).toHaveValue(
      "Raccoon Industries"
    );

    await expect(preview).toContainText(
      "Raccoon Industries"
    );

    await page.getByRole("button", {
      name: "Reset Demo",
    }).click();

    await expect(organization).toHaveValue(
      "Acme Anvil Company"
    );

    await expect(preview).toContainText(
      "Acme Anvil Company"
    );
  });

    test("editing an invalid email updates validation feedback", async ({
    page,
    }) => {
    await page.goto("/demo");

    const email = page.getByRole("textbox", {
        name: "Email for demo-001",
    });

    const row = page.getByRole("row").filter({ has: email });

    // Initially the recipient is valid.
    await expect(row.getByText("Ready")).toBeVisible();

    // Introduce an invalid email address.
    await email.fill("not-an-email");

    await expect(email).toHaveAttribute(
        "aria-invalid",
        "true"
    );

    await expect(row).toContainText(
        "not a valid email address"
    );

    await expect(
        page.getByText("Validation issues: 1")
    ).toBeVisible();

    // Restore the original email.
    await email.fill("alex@example.com");

    await expect(email).toHaveAttribute(
        "aria-invalid",
        "false"
    );

    await expect(row.getByText("Ready")).toBeVisible();

    await expect(
        page.getByText("Validation issues: 0")
    ).toBeVisible();
    });
});
