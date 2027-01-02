/**
 * @jest-environment jsdom
 */

import { createRef } from "react";
import {
  fireEvent,
  screen,
} from "@testing-library/react";

import { renderWithTheme as render } from "./renderWithTheme";
import Button from "../components/ui/Button";

describe("Button", () => {
  it("preserves native click behavior", () => {
    const onClick = jest.fn();

    render(
      <Button onClick={onClick}>
        Create Drafts
      </Button>
    );

    const button = screen.getByRole("button", {
      name: "Create Drafts",
    });

    expect(button).toHaveAttribute("type", "button");

    fireEvent.click(button);

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("accepts a secondary variant", () => {
    render(
      <Button variant="secondary">
        Reset Demo
      </Button>
    );

    const button = screen.getByRole("button", {
      name: "Reset Demo",
    });

    expect(button).toBeEnabled();
    expect(button).not.toHaveAttribute("$variant");
  });

  it("prevents clicks when disabled", () => {
    const onClick = jest.fn();

    render(
      <Button disabled onClick={onClick}>
        Unavailable
      </Button>
    );

    const button = screen.getByRole("button", {
      name: "Unavailable",
    });

    fireEvent.click(button);

    expect(button).toBeDisabled();
    expect(onClick).not.toHaveBeenCalled();
  });

  it("forwards refs to the native button", () => {
    const ref = createRef<HTMLButtonElement>();

    render(
      <Button ref={ref}>
        Focus target
      </Button>
    );

    expect(ref.current).toBeInstanceOf(
      HTMLButtonElement
    );
  });

    it("supports the destructive variant", () => {
    render(
        <Button variant="danger">
        Clear Campaign
        </Button>
    );

    const button = screen.getByRole("button", {
        name: "Clear Campaign",
    });

    expect(button).toBeEnabled();
    expect(button).toHaveAttribute("type", "button");
    expect(button).not.toHaveAttribute("$variant");
    });
});
