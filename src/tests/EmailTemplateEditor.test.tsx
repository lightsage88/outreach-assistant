/**
 * @jest-environment jsdom
 */

import {
  fireEvent,
  render,
  screen,
} from "@testing-library/react";

import EmailTemplateEditor from "../components/EmailTemplateEditor";

describe("EmailTemplateEditor", () => {
  const defaultProps = {
    subject: "General Inquiry",
    body: "Hello {{firstName}}",
    onSubjectChange: jest.fn(),
    onBodyChange: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("displays the supplied templates", () => {
    render(<EmailTemplateEditor {...defaultProps} />);

    expect(
      screen.getByRole("textbox", { name: "Subject" })
    ).toHaveValue("General Inquiry");

    expect(
      screen.getByRole("textbox", { name: "Message" })
    ).toHaveValue("Hello {{firstName}}");
  });

  it("reports subject edits to its parent", () => {
    render(<EmailTemplateEditor {...defaultProps} />);

    fireEvent.change(
      screen.getByRole("textbox", { name: "Subject" }),
      { target: { value: "Audition Inquiry" } }
    );

    expect(defaultProps.onSubjectChange)
      .toHaveBeenCalledWith("Audition Inquiry");
  });

  it("reports body edits to its parent", () => {
    render(<EmailTemplateEditor {...defaultProps} />);

    fireEvent.change(
      screen.getByRole("textbox", { name: "Message" }),
      { target: { value: "Dear {{firstName}}," } }
    );

    expect(defaultProps.onBodyChange)
      .toHaveBeenCalledWith("Dear {{firstName}},");
  });

  it("disables both fields when requested", () => {
    render(
      <EmailTemplateEditor
        {...defaultProps}
        disabled
      />
    );

    expect(
      screen.getByRole("textbox", { name: "Subject" })
    ).toBeDisabled();

    expect(
      screen.getByRole("textbox", { name: "Message" })
    ).toBeDisabled();
  });

  it("documents the supported template variables", () => {
    const { container } = render(
      <EmailTemplateEditor {...defaultProps} />
    );

    const variables = Array.from(
      container.querySelectorAll("code")
    ).map(element => element.textContent);

    expect(variables).toEqual([
      "{{greeting}}",
      "{{firstName}}",
      "{{lastName}}",
      "{{organization}}",
      "{{email}}",
    ]);
  });
});
