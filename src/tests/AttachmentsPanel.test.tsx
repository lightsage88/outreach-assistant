/**
 * @jest-environment jsdom
 */

import {
  fireEvent,
  render,
  screen,
} from "@testing-library/react";

import AttachmentsPanel from "../components/AttachmentsPanel";

describe("AttachmentsPanel", () => {
  const emptyAttachments = {
    resume: null,
    headshot: null,
  };

  it("reports selected files to its parent", () => {
    const onSelect = jest.fn();

    render(
      <AttachmentsPanel
        mode="demo"
        attachments={emptyAttachments}
        error=""
        onSelect={onSelect}
        onRemove={jest.fn()}
      />
    );

    const file = new File(
      ["%PDF-1.4"],
      "audition-resume.pdf",
      { type: "application/pdf" }
    );

    const input = screen.getByLabelText(
      "Resume (PDF)"
    ) as HTMLInputElement;

    fireEvent.change(input, {
      target: { files: [file] },
    });

    expect(onSelect).toHaveBeenCalledWith(
      "resume",
      file
    );

    // Allows the same file to be selected again.
    expect(input.value).toBe("");
  });

  it("displays selected files and reports removal", () => {
    const onRemove = jest.fn();

    const resume = new File(
      ["%PDF-1.4"],
      "audition-resume.pdf",
      { type: "application/pdf" }
    );

    render(
      <AttachmentsPanel
        mode="demo"
        attachments={{
          resume,
          headshot: null,
        }}
        error=""
        onSelect={jest.fn()}
        onRemove={onRemove}
      />
    );

    expect(
      screen.getByText(/Selected: audition-resume.pdf/)
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Remove resume",
      })
    );

    expect(onRemove).toHaveBeenCalledWith("resume");
  });

  it("announces errors and disables controls", () => {
    render(
      <AttachmentsPanel
        mode="demo"
        attachments={emptyAttachments}
        error="Resume has an unsupported file format."
        disabled
        onSelect={jest.fn()}
        onRemove={jest.fn()}
      />
    );

    expect(
      screen.getByRole("alert")
    ).toHaveTextContent(
      "Resume has an unsupported file format."
    );

    expect(
      screen.getByLabelText("Resume (PDF)")
    ).toBeDisabled();

    expect(
      screen.getByLabelText("Headshot (JPG or PNG)")
    ).toBeDisabled();
  });
});
