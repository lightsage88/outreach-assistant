/**
 * @jest-environment jsdom
 */

import { createRef } from "react";
import {
  fireEvent,
  screen,
} from "@testing-library/react";

import {renderWithTheme as render } from "./renderWithTheme";
import FormField from "../components/ui/FormField";
import TextInput from "../components/ui/TextInput";

describe("TextInput", () => {
  it("works with accessible FormField labels", () => {
    render(
      <FormField
        id="test-subject"
        label="Subject"
        description="Enter a subject line."
      >
        {props => (
          <TextInput {...props} type="text" />
        )}
      </FormField>
    );

    const input = screen.getByRole("textbox", {
      name: "Subject",
    });

    expect(input).toHaveAttribute(
      "aria-describedby",
      "test-subject-description"
    );
  });

  it("forwards refs to the underlying input", () => {
    const ref = createRef<HTMLInputElement>();

    render(
      <TextInput
        ref={ref}
        aria-label="Focus target"
      />
    );

    expect(ref.current).toBeInstanceOf(
      HTMLInputElement
    );

    ref.current?.focus();

    expect(
      screen.getByRole("textbox", {
        name: "Focus target",
      })
    ).toHaveFocus();
  });

  it("preserves native input change events", () => {
    const onChange = jest.fn();

    render(
      <TextInput
        aria-label="Subject"
        defaultValue="Original"
        onChange={onChange}
      />
    );

    const input = screen.getByRole("textbox", {
      name: "Subject",
    });

    fireEvent.change(input, {
      target: { value: "Updated" },
    });

    expect(input).toHaveValue("Updated");
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("supports disabled controls", () => {
    render(
      <TextInput
        aria-label="Disabled subject"
        disabled
      />
    );

    expect(
      screen.getByRole("textbox", {
        name: "Disabled subject",
      })
    ).toBeDisabled();
  });
});
