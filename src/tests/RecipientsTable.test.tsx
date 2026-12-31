/**
 * @jest-environment jsdom
 */

import {
  fireEvent,
  screen,
} from "@testing-library/react";

import { renderWithTheme as render } from "./renderWithTheme";

import RecipientsTable from "../components/RecipientsTable";
import type { Recipient } from "../app/types/recipient";

describe("RecipientsTable", () => {
  const recipients: Recipient[] = [
    {
      id: "demo-001",
      email: "alex@example.com",
      firstName: "Alex",
      organization: "Acme Anvil Company",
    },
  ];

  it("reports field edits without managing campaign state", () => {
    const onChange = jest.fn();

    render(
      <RecipientsTable
        recipients={recipients}
        issuesByRecipient={{}}
        onChange={onChange}
      />
    );

    fireEvent.change(
      screen.getByRole("textbox", {
        name: "Organization for demo-001",
      }),
      { target: { value: "Raccoon Industries" } }
    );

    expect(onChange).toHaveBeenCalledWith(
      "demo-001",
      "organization",
      "Raccoon Industries"
    );
  });

  it("associates validation errors with the email input", () => {
    render(
      <RecipientsTable
        recipients={recipients}
        issuesByRecipient={{
          "demo-001": [
            {
              recipientId: "demo-001",
              type: "invalid-email",
              message: "Invalid email address.",
            },
          ],
        }}
        onChange={jest.fn()}
      />
    );

    const email = screen.getByRole("textbox", {
      name: "Email for demo-001",
    });

    expect(email).toHaveAttribute("aria-invalid", "true");

    const describedBy = email.getAttribute("aria-describedby");

    expect(describedBy).toBeTruthy();
    expect(document.getElementById(describedBy!))
      .toHaveTextContent("Invalid email address.");
  });

  it("disables editing while a batch is running", () => {
    render(
      <RecipientsTable
        recipients={recipients}
        issuesByRecipient={{}}
        disabled
        onChange={jest.fn()}
      />
    );

    expect(
      screen.getByRole("textbox", {
        name: "Email for demo-001",
      })
    ).toBeDisabled();
  });

  it("renders an empty state", () => {
    render(
      <RecipientsTable
        recipients={[]}
        issuesByRecipient={{}}
        onChange={jest.fn()}
      />
    );

    expect(
      screen.getByText("No recipients parsed yet.")
    ).toBeInTheDocument();
  });
});
