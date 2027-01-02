/**
 * @jest-environment jsdom
 */

import { createRef } from "react";
import {
  fireEvent,
  screen,
} from "@testing-library/react";
import { renderWithTheme as render } from "./renderWithTheme";

import FormField from "../components/ui/FormField";
import TextArea from "../components/ui/TextArea";

describe("TextArea", () => {
  it("works with accessible FormField labels", () => {
    render(
      <FormField
        id="test-message"
        label="Message"
        description="Enter your message."
      >
        {props => (
          <TextArea {...props} rows={5} />
        )}
      </FormField>
    );

    const textarea = screen.getByRole("textbox", {
      name: "Message",
    });

    expect(textarea).toHaveAttribute(
      "aria-describedby",
      "test-message-description"
    );

    expect(textarea).toHaveAttribute("rows", "5");
  });

  it("supports multiline text editing", () => {
    const onChange = jest.fn();

    render(
      <TextArea
        aria-label="Message"
        defaultValue="First line"
        onChange={onChange}
      />
    );

    const textarea = screen.getByRole("textbox", {
      name: "Message",
    });

    fireEvent.change(textarea, {
      target: {
        value: "First line\nSecond line",
      },
    });

    expect(textarea).toHaveValue(
      "First line\nSecond line"
    );

    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("forwards refs to the native textarea", () => {
    const ref = createRef<HTMLTextAreaElement>();

    render(
      <TextArea
        ref={ref}
        aria-label="Focus target"
      />
    );

    expect(ref.current).toBeInstanceOf(
      HTMLTextAreaElement
    );

    ref.current?.focus();

    expect(
      screen.getByRole("textbox", {
        name: "Focus target",
      })
    ).toHaveFocus();
  });

  it("supports disabled state", () => {
    render(
      <TextArea
        aria-label="Disabled message"
        disabled
      />
    );

    expect(
      screen.getByRole("textbox", {
        name: "Disabled message",
      })
    ).toBeDisabled();
  });
});
