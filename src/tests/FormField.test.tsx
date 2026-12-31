/**
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";

import FormField from "../components/ui/FormField";

describe("FormField", () => {
  it("associates a label with its control", () => {
    render(
      <FormField label="First name">
        {props => <input {...props} />}
      </FormField>
    );

    const input = screen.getByRole("textbox", {
      name: "First name",
    });

    expect(input).toHaveAttribute("id");
    expect(input.id).not.toBe("");
  });

  it("associates descriptions and errors with the control", () => {
    render(
      <FormField
        id="test-email"
        label="Email"
        description="Enter your email address."
        error="Enter a valid email address."
      >
        {props => (
          <input {...props} type="email" />
        )}
      </FormField>
    );

    const input = screen.getByRole("textbox", {
      name: "Email",
    });

    expect(input).toHaveAttribute(
      "aria-invalid",
      "true"
    );

    expect(input).toHaveAttribute(
      "aria-describedby",
      "test-email-description test-email-error"
    );

    expect(
      screen.getByRole("alert")
    ).toHaveTextContent(
      "Enter a valid email address."
    );
  });

  it("generates unique IDs for separate fields", () => {
    render(
      <>
        <FormField label="First name">
          {props => <input {...props} />}
        </FormField>

        <FormField label="Last name">
          {props => <input {...props} />}
        </FormField>
      </>
    );

    const firstName = screen.getByRole("textbox", {
      name: "First name",
    });

    const lastName = screen.getByRole("textbox", {
      name: "Last name",
    });

    expect(firstName.id).not.toBe(lastName.id);
  });
});
