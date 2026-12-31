/**
 * @jest-environment jsdom
 */

import {
  fireEvent,
  screen,
} from "@testing-library/react";

import { renderWithTheme as render } from "./renderWithTheme";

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

  
    it("displays accessible template fields", () => {
    render(<EmailTemplateEditor {...defaultProps} />);

    const subject = screen.getByRole("textbox", {
        name: "Subject",
    });

    const message = screen.getByRole("textbox", {
        name: "Message",
    });

    expect(subject).toHaveValue("General Inquiry");
    expect(message).toHaveValue("Hello {{firstName}}");

    expect(subject).toHaveAttribute(
        "aria-describedby",
        "subject-template-description"
    );

    expect(message).toHaveAttribute(
        "aria-describedby",
        "body-template-description"
    );

    expect(
        screen.getByText(
        "Use recipient variables to personalize the subject line."
        )
    ).toBeInTheDocument();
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
