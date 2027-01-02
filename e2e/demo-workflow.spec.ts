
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

      test("editing a template updates personalized previews", async ({
      page,
      }) => {
      await page.goto("/demo");

      const subject = page.getByRole("textbox", {
          name: "Subject",
      });

      const message = page.getByRole("textbox", {
          name: "Message",
      });

      const preview = page.getByRole("region", {
          name: "Rendered email preview",
      });

      await subject.fill("Hello {{firstName}}");

      await message.fill(
          "Dear {{firstName}}, welcome to {{organization}}."
      );

      // The first recipient sees their own personalized text.
      await expect(preview).toContainText(
          "Dear Alex, welcome to Acme Anvil Company."
      );

      // Switching recipients renders the SAME template
      // with different recipient values.
      await page.getByRole("combobox", {
          name: "Preview Recipient",
      }).selectOption("demo-002");

      await expect(preview).toContainText(
          "Dear Jordan, welcome to Sample Parking Lots."
      );

      // Reset restores the original demo template.
      await page.getByRole("button", {
          name: "Reset Demo",
      }).click();

      await expect(subject).toHaveValue("General Inquiry");

      await expect(message).toContainText(
          "I'm reaching out to introduce myself"
      );

      await expect(preview).toContainText(
          "Acme Anvil Company"
      );
      });

      test("campaign stages are sibling sections", async ({ page }) => {
          await page.goto("/demo");

          const headings = [
          "Parsed Recipients (2)",
          "Email Template",
          "Attachments",
          "Email Preview",
          "Campaign Drafts",
          ];

          for (const heading of headings) {
          await expect(
              page.locator("main > section > h2", {
              hasText: heading,
              })
          ).toHaveCount(1);
          }
      });

      test("selecting and removing a demo attachment", async ({
      page,
      }) => {
      await page.goto("/demo");

      const panel = page.getByRole("region", {
          name: "Attachments",
      });

      const resumeInput = panel.getByLabel("Resume (PDF)");

      const testFile = {
          name: "audition-resume.pdf",
          mimeType: "application/pdf",
          buffer: Buffer.from("%PDF-1.4\nTest document"),
      };

      await resumeInput.setInputFiles(testFile);

      await expect(panel).toContainText(
          "Selected: audition-resume.pdf"
      );

      const removeResume = panel.getByRole("button", {
        name: "Remove resume",
      });

      await expect(removeResume).toHaveCSS(
        "background-color",
        "rgb(38, 52, 73)"
      );

      await expect(removeResume).toBeEnabled();

      await removeResume.click();

      await expect(panel).not.toContainText(
          "audition-resume.pdf"
      );

      // Selecting the same file again must still work.
      await resumeInput.setInputFiles(testFile);

      await expect(panel).toContainText(
          "Selected: audition-resume.pdf"
      );

      // Resetting the demo clears the attachment.
      await page.getByRole("button", {
          name: "Reset Demo",
      }).click();

      await expect(panel).not.toContainText(
          "audition-resume.pdf"
      );
      });

      test("rejecting an unsupported attachment", async ({
      page,
      }) => {
      await page.goto("/demo");

      const panel = page.getByRole("region", {
          name: "Attachments",
      });

      await panel.getByLabel("Resume (PDF)").setInputFiles({
          name: "notes.txt",
          mimeType: "text/plain",
          buffer: Buffer.from("Not a PDF"),
      });

      await expect(
          panel.getByRole("alert")
      ).toHaveText("resume has an unsupported file format.");

      await expect(
          panel.getByRole("button", {
          name: "Remove resume",
          })
      ).toHaveCount(0);
      });

      test("recipient import preserves Tab insertion and keyboard exit", async ({
      page,
      }) => {
      await page.goto("/demo");

      const importPanel = page.getByRole("region", {
          name: "Import Recipients",
      });

      const input = importPanel.getByRole("textbox", {
          name: "Recipient spreadsheet data",
      });

      const parseButton = importPanel.getByRole("button", {
          name: "Parse Recipients",
      });

      await expect(parseButton).toHaveCSS(
        "background-color",
        "rgb(79, 70, 229)"
      );

      await input.fill("Alex");

      // Tab inserts a literal tab instead of moving focus.
      await input.press("Tab");

      await expect(input).toHaveValue("Alex\t");
      await expect(input).toBeFocused();

      // Escape lets the user leave the textarea.
      await input.press("Escape");

      await expect(parseButton).toBeFocused();

      // Shift+Tab still supports normal backwards navigation.
      await parseButton.press("Shift+Tab");

      await expect(input).toBeFocused();

      // The tab-separated content has not changed.
      await expect(input).toHaveValue("Alex\t");
      });


      test("Export Ready Drafts downloads a CSV and respects validation", async ({
        page,
      }) => {
        await page.goto("/demo");

        const exportButton = page.getByRole("button", {
          name: "Export Ready Drafts",
        });

        // The supporting action uses our secondary styling.
        await expect(exportButton).toHaveCSS(
          "background-color",
          "rgb(38, 52, 73)"
        );

        await expect(exportButton).toBeEnabled();

        // Clicking the button must still produce a real download.
        const [download] = await Promise.all([
          page.waitForEvent("download"),
          exportButton.click(),
        ]);

        expect(download.suggestedFilename()).toBe(
          "outreach-campaign.csv"
        );

        // Invalidate both demo recipients.
        await page.getByRole("textbox", {
          name: "Email for demo-001",
        }).fill("invalid-email");

        await page.getByRole("textbox", {
          name: "Email for demo-002",
        }).fill("also-invalid");

        // There are now no ready drafts to export.
        await expect(exportButton).toBeDisabled();
      });


      test("template fields expose accessible guidance", async ({
      page,
      }) => {
      await page.goto("/demo");

      const subject = page.getByRole("textbox", {
          name: "Subject",
      });

      const message = page.getByRole("textbox", {
          name: "Message",
      });

      // Both fields have accessible descriptions.
      await expect(subject).toHaveAttribute(
          "aria-describedby",
          "subject-template-description"
      );

      await expect(message).toHaveAttribute(
          "aria-describedby",
          "body-template-description"
      );

      // The descriptions actually exist in the DOM.
      await expect(
          page.locator("#subject-template-description")
      ).toContainText("personalize the subject line");

      await expect(
          page.locator("#body-template-description")
      ).toContainText("personalize this message");

      // Editing must still update the rendered preview.
      await subject.fill("Hello {{firstName}}");
      await message.fill("Greetings, {{firstName}}!");

      await expect(
          page.getByRole("region", {
          name: "Rendered email preview",
          })
      ).toContainText("Greetings, Alex!");
      });


  test("message textarea preserves multiline editing", async ({
    page,
  }) => {
    await page.goto("/demo");

    const message = page.getByRole("textbox", {
      name: "Message",
    });

    const preview = page.getByRole("region", {
      name: "Rendered email preview",
    });

    const template =
      "Hello {{firstName}},\n\n" +
      "Thank you for your consideration.";

    await expect(message).toBeEnabled();
    await message.fill(template);

    // The editor must preserve the actual newlines.
    await expect(message).toHaveValue(template);

    // Both paragraphs appear in the rendered email.
    await expect(preview).toContainText("Hello Alex,");

    await expect(preview).toContainText(
      "Thank you for your consideration."
    );

    // Verify normal keyboard behavior.
    await message.focus();

    await message.press("Shift+Tab");

    await expect(
      page.getByRole("textbox", {
        name: "Subject",
      })
    ).toBeFocused();
  });



  test("subject field supports keyboard focus and editing", async ({
    page,
  }) => {
    await page.goto("/demo");

    const subject = page.getByRole("textbox", {
      name: "Subject",
    });

    const message = page.getByRole("textbox", {
      name: "Message",
    });

    // Wait for React hydration to complete.
    await expect(subject).toBeEnabled();
    await expect(message).toBeEnabled();

    // Establish the starting focus explicitly.
    await message.focus();
    await expect(message).toBeFocused();

    // Shift+Tab from Message moves focus to Subject.
    await message.press("Shift+Tab");

    await expect(subject).toBeFocused();

    // Keyboard focus should be visibly indicated.
    await expect(subject).toHaveCSS(
      "outline-style",
      "solid"
    );

    // Editing remains functional.
    await subject.fill("Hello {{firstName}}");

    await expect(subject).toHaveValue(
      "Hello {{firstName}}"
    );
  });

  test("recipient fields support keyboard navigation and personalization", async ({
    page,
  }) => {
    await page.goto("/demo");

    const firstName = page.getByRole("textbox", {
      name: "First name for demo-001",
    });

    const lastName = page.getByRole("textbox", {
      name: "Last name for demo-001",
    });

    const message = page.getByRole("textbox", {
      name: "Message",
    });

    const preview = page.getByRole("region", {
      name: "Rendered email preview",
    });

    // Create a template that uses the recipient's name.
    await message.fill("Hello {{firstName}}!");

    // Recipient fields retain normal Tab navigation.
    await firstName.focus();
    await firstName.press("Tab");

    await expect(lastName).toBeFocused();

    // Editing recipient data updates the preview.
    await firstName.fill("Avery");

    await expect(preview).toContainText("Hello Avery!");

    // Reset restores the original recipient.
    await page.getByRole("button", {
      name: "Reset Demo",
    }).click();

    await expect(firstName).toHaveValue("Alex");
  });

  test("defaults to a dark appearance", async ({ page }) => {
    await page.goto("/demo");

    await expect(page.locator("html")).toHaveAttribute(
      "data-theme",
      "dark"
    );

    await expect(page.locator("body")).toHaveCSS(
      "background-color",
      "rgb(11, 18, 32)"
    );
  });

test("appearance selector changes and remembers the theme", async ({
  page,
}) => {
  await page.goto("/demo");

  const appearance = page.getByRole("combobox", {
    name: "Appearance",
  });

  await expect(appearance).toHaveValue("dark");

  // Choose light mode.
  await appearance.selectOption("light");

  await expect(page.locator("html")).toHaveAttribute(
    "data-theme",
    "light"
  );

  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(248, 250, 252)"
  );

  // The preference survives a reload.
  await page.reload();

  await expect(appearance).toHaveValue("light");

  await expect(page.locator("html")).toHaveAttribute(
    "data-theme",
    "light"
  );

  // Switch back to dark.
  await appearance.selectOption("dark");

  await expect(page.locator("html")).toHaveAttribute(
    "data-theme",
    "dark"
  );
});

  test("system theme follows the operating system", async ({
    page,
  }) => {
    await page.emulateMedia({
      colorScheme: "light",
    });

    await page.goto("/demo");

    const appearance = page.getByRole("combobox", {
      name: "Appearance",
    });

    await appearance.selectOption("system");

    await expect(page.locator("html")).toHaveAttribute(
      "data-theme",
      "light"
    );

    // Simulate the operating system switching to dark.
    await page.emulateMedia({
      colorScheme: "dark",
    });

    await expect(page.locator("html")).toHaveAttribute(
      "data-theme",
      "dark"
    );

    // The selected preference remains System.
    await expect(appearance).toHaveValue("system");
  });

  test("uses the dark background before hydration", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      javaScriptEnabled: false,
    });

    try {
      const page = await context.newPage();

      await page.goto("/demo");

      await expect(page.locator("body")).toHaveCSS(
        "background-color",
        "rgb(11, 18, 32)"
      );
    } finally {
      await context.close();
    }
  });

  test("landing page surfaces follow the selected theme", async ({
    page,
  }) => {
    await page.goto("/");

    const appearance = page.getByRole("combobox", {
      name: "Appearance",
    });

    const hero = page.locator("main section").first();

    // Dark is the default appearance.
    await expect(hero).toHaveCSS(
      "background-color",
      "rgb(24, 36, 56)"
    );

    // Switching to light updates the hero.
    await appearance.selectOption("light");

    await expect(hero).toHaveCSS(
      "background-color",
      "rgb(255, 255, 255)"
    );

    // Switching back restores the dark surface.
    await appearance.selectOption("dark");

    await expect(hero).toHaveCSS(
      "background-color",
      "rgb(24, 36, 56)"
    );
  });

  test("workspace panels follow the selected theme", async ({
    page,
  }) => {
    await page.goto("/demo");

    const appearance = page.getByRole("combobox", {
      name: "Appearance",
    });

    const importPanel = page.locator(
      'section[aria-labelledby="import-recipients-heading"]'
    );

    // Dark theme.
    await expect(importPanel).toHaveCSS(
      "background-color",
      "rgb(24, 36, 56)"
    );

    await expect(importPanel).toHaveCSS(
      "border-top-color",
      "rgb(51, 65, 85)"
    );

    // Light theme.
    await appearance.selectOption("light");

    await expect(importPanel).toHaveCSS(
      "background-color",
      "rgb(255, 255, 255)"
    );

    await expect(importPanel).toHaveCSS(
      "border-top-color",
      "rgb(203, 213, 225)"
    );
  });

  test("Gmail batch panel follows the selected theme", async ({
    page,
  }) => {
    await page.goto("/workspace");

    const appearance = page.getByRole("combobox", {
      name: "Appearance",
    });

    const batchPanel = page
      .getByRole("heading", {
        name: "Save a batch of Gmail drafts",
      })
      .locator("..");

    // The private workspace initially uses dark mode.
    await expect(batchPanel).toHaveCSS(
      "background-color",
      "rgb(23, 37, 84)"
    );

    await expect(batchPanel).toHaveCSS(
      "border-top-color",
      "rgb(99, 102, 241)"
    );

    // Switching to Light updates the panel.
    await appearance.selectOption("light");

    await expect(batchPanel).toHaveCSS(
      "background-color",
      "rgb(238, 242, 255)"
    );

    await expect(batchPanel).toHaveCSS(
      "border-top-color",
      "rgb(165, 180, 252)"
    );

    // Switching back to Dark restores the original colors.
    await appearance.selectOption("dark");

    await expect(batchPanel).toHaveCSS(
      "background-color",
      "rgb(23, 37, 84)"
    );
  });

    test("Reset Demo uses secondary styling and preserves behavior", async ({
      page,
    }) => {
      await page.goto("/demo");

      const appearance = page.getByRole("combobox", {
        name: "Appearance",
      });

      const reset = page.getByRole("button", {
        name: "Reset Demo",
      });

      await expect(reset).toHaveCSS(
        "background-color",
        "rgb(38, 52, 73)"
      );

      await appearance.selectOption("light");

      await expect(reset).toHaveCSS(
        "background-color",
        "rgb(226, 232, 240)"
      );

      const firstName = page.getByRole("textbox", {
        name: "First name for demo-001",
      });

      await expect(firstName).toBeEnabled();

      await firstName.fill("Avery");
      await expect(firstName).toHaveValue("Avery");

      await reset.click();

      await expect(firstName).toHaveValue("Alex");
    });

    test("Clear Campaign requires confirmation", async ({
      page,
    }) => {
      await page.goto("/workspace");

      const clear = page.getByRole("button", {
        name: "Clear Campaign",
      });

      await expect(clear).toHaveCSS(
        "background-color",
        "rgb(185, 28, 28)"
      );

      const importInput = page.getByRole("textbox", {
        name: "Recipient spreadsheet data",
      });

      await importInput.fill(
        "email\tfirstName\nalex@example.com\tAlex"
      );

      await page.getByRole("button", {
        name: "Parse Recipients",
      }).click();

      await expect(
        page.getByText("Total recipients: 1")
      ).toBeVisible();

      const dialog = page.getByRole("dialog", {
        name: "Clear this campaign?",
      });

      // Opening confirmation must not clear data.
      await clear.click();
      await expect(dialog).toBeVisible();

      await expect(
        page.getByText("Total recipients: 1")
      ).toBeVisible();

      // Cancel preserves the campaign.
      await dialog.getByRole("button", {
        name: "Cancel",
      }).click();

      await expect(dialog).not.toBeVisible();

      await expect(
        page.getByText("Total recipients: 1")
      ).toBeVisible();

      // Escape also cancels.
      await clear.click();
      await expect(dialog).toBeVisible();

      await page.keyboard.press("Escape");
      await expect(dialog).not.toBeVisible();

      await expect(
        page.getByText("Total recipients: 1")
      ).toBeVisible();

      // Explicit confirmation finally clears it.
      await clear.click();

      await dialog.getByRole("button", {
        name: "Clear campaign",
        exact: true,
      }).click();

      await expect(dialog).not.toBeVisible();

      await expect(
        page.getByText("Total recipients: 0")
      ).toBeVisible();

      await expect(importInput).toHaveValue("");
    });

    test("Gmail connection controls use themed buttons and disconnect safely", async ({
      page,
    }) => {
      let disconnectRequests = 0;

      // Simulate an existing Gmail session. No real Google
      // authentication or Gmail operations will occur.
      await page.route("**/api/gmail/status", async route => {
        if (route.request().method() === "DELETE") {
          disconnectRequests += 1;

          await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({ connected: false }),
          });
          return;
        }

        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ connected: true }),
        });
      });

      await page.goto("/workspace");

      const disconnect = page.getByRole("button", {
        name: "Disconnect Gmail Locally",
      });

      await expect(disconnect).toBeVisible();
      await expect(disconnect).toBeEnabled();

      await expect(disconnect).toHaveCSS(
        "background-color",
        "rgb(38, 52, 73)"
      );

      await disconnect.click();

      await expect(disconnect).toHaveCount(0);
      expect(disconnectRequests).toBe(1);

      const connect = page.getByRole("button", {
        name: "Connect Gmail",
        exact: true,
      });

      await expect(connect).toBeVisible();

      // Move the mouse away from the button.
      // The previous click left it in a hovered state.
      await page.mouse.move(0, 0);

      await expect(connect).toHaveCSS(
        "background-color",
        "rgb(79, 70, 229)"
      );

      // Also verify the button's actual hover styling.
      await connect.hover();

      await expect(connect).toHaveCSS(
        "background-color",
        "rgb(67, 56, 202)"
      );

      // We deliberately do not click Connect Gmail.
      // That would begin the real OAuth redirect.
    });

    test("Prepare Gmail Drafts preserves loading and disabled states", async ({
      page,
    }) => {
      let preparationRequests = 0;
      let releaseRequest!: () => void;

      // Hold the mocked response so we can inspect
      // the button while preparation is in progress.
      const pendingResponse = new Promise<void>(resolve => {
        releaseRequest = resolve;
      });

      await page.route("**/api/gmail/status", async route => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ connected: false }),
        });
      });

      await page.route("**/api/gmail/prepare-drafts", async route => {
        preparationRequests += 1;

        await pendingResponse;

        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ count: 1 }),
        });
      });

      await page.goto("/workspace");

      const prepare = page.getByRole("button", {
        name: "Prepare Gmail Drafts",
        exact: true,
      });

      // Initially there are no ready drafts.
      await expect(prepare).toBeDisabled();

      // Import one valid recipient.
      await page.getByRole("textbox", {
        name: "Recipient spreadsheet data",
      }).fill(
        "email\tfirstName\torganization\tgreeting\n" +
        "alex@example.com\tAlex\tAcme\tDear Alex,"
      );

      await page.getByRole("button", {
        name: "Parse Recipients",
      }).click();

      await expect(
        page.getByText("Ready: 1", { exact: true })
      ).toBeVisible();

      await expect(prepare).toBeEnabled();

      await page.mouse.move(0, 0);

      await expect(prepare).toHaveCSS(
        "background-color",
        "rgb(79, 70, 229)"
      );

      // Begin preparation. The API response is held.
      await prepare.click();

      const busyButton = page.getByRole("button", {
        name: "Preparing Gmail Drafts...",
      });

      await expect(busyButton).toBeDisabled();
      await expect(busyButton).toHaveAttribute(
        "aria-busy",
        "true"
      );

      // Allow the mocked request to complete.
      releaseRequest();

      await expect(prepare).toBeEnabled();
      await expect(prepare).toHaveAttribute(
        "aria-busy",
        "false"
      );

      await expect(
        page.getByText("Prepared 1 Gmail-compatible draft.")
      ).toBeVisible();

      expect(preparationRequests).toBe(1);
    });
    
    test("private campaign persists without an infinite render loop", async ({
      page,
    }) => {
      const renderErrors: string[] = [];
      const updateLoop = /maximum update depth|too many re-renders/i;

      page.on("pageerror", error => {
        if (updateLoop.test(error.message)) {
          renderErrors.push(error.message);
        }
      });

      page.on("console", message => {
        if (
          message.type() === "error" &&
          updateLoop.test(message.text())
        ) {
          renderErrors.push(message.text());
        }
      });

      await page.route("**/api/gmail/status", async route => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ connected: false }),
        });
      });

      await page.goto("/workspace");

      await page.getByRole("textbox", {
        name: "Recipient spreadsheet data",
      }).fill(
        "email\tfirstName\torganization\tgreeting\n" +
        "alex@example.com\tAlex\tAcme\tDear Alex,"
      );

      await page.getByRole("button", {
        name: "Parse Recipients",
      }).click();

      await expect(
        page.getByText("Total recipients: 1", { exact: true })
      ).toBeVisible();

      await page.getByRole("textbox", {
        name: "Subject",
      }).fill("Hello {{firstName}}");

      // Confirm changes have reached localStorage
      // before reloading.
      await expect.poll(async () => {
        return page.evaluate(() => {
          const raw = localStorage.getItem(
            "outreach-assistant:campaign:v1"
          );
          if (!raw) return null;

          const campaign = JSON.parse(raw);
          return {
            recipients: campaign.recipients.length,
            subject: campaign.subjectTemplate,
          };
        });
      }).toEqual({
        recipients: 1,
        subject: "Hello {{firstName}}",
      });

      await page.reload();

      await expect(
        page.getByText("Total recipients: 1", { exact: true })
      ).toBeVisible();

      await expect(
        page.getByRole("textbox", { name: "Subject" })
      ).toHaveValue("Hello {{firstName}}");

      expect(renderErrors).toEqual([]);
    });

    test("Save Previewed Draft protects validation and prevents duplicate submissions", async ({
      page,
    }) => {
      let saveRequests = 0;
      let releaseSave!: () => void;

      const pendingSave = new Promise<void>(resolve => {
        releaseSave = resolve;
      });

      // Simulate Gmail being connected.
      await page.route("**/api/gmail/status", async route => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ connected: true }),
        });
      });

      // Never contact the real Gmail API.
      await page.route("**/api/gmail/create-draft", async route => {
        saveRequests += 1;
        await pendingSave;

        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ id: "mock-draft-001" }),
        });
      });

      await page.goto("/workspace");

      const save = page.getByRole("button", {
        name: "Save Previewed Draft to Gmail",
        exact: true,
      });

      // No campaign means nothing can be saved.
      await expect(save).toBeDisabled();

      await page.getByRole("textbox", {
        name: "Recipient spreadsheet data",
      }).fill(
        "email\tfirstName\torganization\tgreeting\n" +
        "alex@example.com\tAlex\tAcme\tDear Alex,"
      );

      await page.getByRole("button", {
        name: "Parse Recipients",
      }).click();

      await expect(save).toBeEnabled();

      const email = page.getByRole("textbox", {
        name: "Email for recipient-001",
      });

      // Invalid recipients cannot be saved.
      await email.fill("not-an-email");
      await expect(save).toBeDisabled();

      await email.fill("alex@example.com");
      await expect(save).toBeEnabled();

      await page.mouse.move(0, 0);

      await expect(save).toHaveCSS(
        "background-color",
        "rgb(79, 70, 229)"
      );

      // Accept the application's native confirmation.
      page.once("dialog", dialog => dialog.accept());

      await save.click();

      const saving = page.getByRole("button", {
        name: "Saving to Gmail...",
      });

      await expect(saving).toBeDisabled();
      await expect(saving).toHaveAttribute(
        "aria-busy",
        "true"
      );

      await expect.poll(() => saveRequests).toBe(1);

      // Complete the mocked request.
      releaseSave();

      await expect(save).toBeEnabled();
      await expect(save).toHaveAttribute(
        "aria-busy",
        "false"
      );

      await expect(
        page.getByText("Draft successfully saved to Gmail!")
      ).toBeVisible();

      // Exactly one create request was made.
      expect(saveRequests).toBe(1);
    });
});
