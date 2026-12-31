/**
 * @jest-environment jsdom
 */

import {
  fireEvent,
  render,
  screen,
} from "@testing-library/react";

import EmailPreview from "../components/EmailPreview";
import type { Recipient } from "../app/types/recipient";

describe("EmailPreview", () => {
  const recipients: Recipient[] = [
    {
      id: "demo-001",
      email: "alex@example.com",
      firstName: "Alex",
      organization: "Acme Anvil Company",
    },
    {
      id: "demo-002",
      email: "jordan@example.com",
      firstName: "Jordan",
      organization: "Sample Parking Lots",
    },
  ];

  it("renders the selected recipient and personalized message", () => {
    render(
      <EmailPreview
        recipients={recipients}
        recipient={recipients[0]}
        subject="Hello Alex"
        body="Dear Alex, welcome to **Acme Anvil Company**."
        onRecipientChange={jest.fn()}
      />
    );

    expect(
      screen.getByRole("combobox", {
        name: "Preview Recipient",
      })
    ).toHaveValue("demo-001");

    expect(
      screen.getByRole("region", {
        name: "Rendered email preview",
      })
    ).toHaveTextContent("Acme Anvil Company");

    expect(screen.getByText("Hello Alex"))
      .toBeInTheDocument();
  });

  it("reports recipient changes to its parent", () => {
    const onRecipientChange = jest.fn();

    render(
      <EmailPreview
        recipients={recipients}
        recipient={recipients[0]}
        subject="Test subject"
        body="Test body"
        onRecipientChange={onRecipientChange}
      />
    );

    fireEvent.change(
      screen.getByRole("combobox", {
        name: "Preview Recipient",
      }),
      { target: { value: "demo-002" } }
    );

    expect(onRecipientChange)
      .toHaveBeenCalledWith("demo-002");
  });

  it("renders an empty state without a recipient", () => {
    render(
      <EmailPreview
        recipients={[]}
        subject=""
        body=""
        onRecipientChange={jest.fn()}
      />
    );

    expect(
      screen.getByText(
        /Import at least one recipient to preview the email/
      )
    ).toBeInTheDocument();
  });
});
