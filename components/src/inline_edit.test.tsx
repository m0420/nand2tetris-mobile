import { Bus, HIGH, LOW } from "@nand2tetris/simulator/chip/chip.js";
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { InlineEdit } from "./inline_edit.js";
import { Pinout, reducePin } from "./pinout.js";

describe("1 bit values", () => {
  it("toggles a 1 bit pin on tap without an input field", () => {
    const pin = new Bus("a");
    const Wrapper = () => {
      const [pins, setPins] = useState([reducePin(pin)]);
      return (
        <Pinout
          pins={pins}
          toggle={() => {
            pin.toggle();
            setPins([reducePin(pin)]);
          }}
        />
      );
    };
    render(<Wrapper />);

    fireEvent.click(screen.getByRole("button", { name: "0" }));
    expect(pin.busVoltage).toBe(HIGH);
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "1" }));
    expect(pin.busVoltage).toBe(LOW);
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });
});

describe("<InlineEdit />", () => {
  const setup = () => {
    const onChange = vi.fn();
    const onToggle = vi.fn();
    render(
      <InlineEdit
        value="5"
        word={5}
        title="RAM[0]"
        numeric
        onChange={onChange}
        onToggle={onToggle}
      />,
    );
    fireEvent.click(screen.getByText("5"));
    return { onChange, onToggle };
  };
  const field = () => screen.getByRole("textbox", { name: "Value" });

  it("shows 16 switches and a number pad field", () => {
    setup();
    const bits = screen.getAllByRole("button", { name: /^Bit / });
    expect(bits.map((bit) => bit.textContent).join("")).toBe(
      "0000000000000101",
    );
    expect(field()).toHaveAttribute("inputmode", "numeric");
    expect(field()).toHaveAttribute("enterkeyhint", "done");
  });

  it("switches a bit and stays open", () => {
    const { onChange, onToggle } = setup();
    fireEvent.click(screen.getByRole("button", { name: "Bit 1" }));
    expect(onToggle).toHaveBeenCalledWith(1);
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("takes over the number when the field is left", () => {
    const { onChange } = setup();
    fireEvent.change(field(), { target: { value: "42" } });
    fireEvent.blur(field());
    expect(onChange).toHaveBeenCalledExactlyOnceWith("42");
  });

  it("takes over the number with Done", () => {
    const { onChange } = setup();
    fireEvent.change(field(), { target: { value: "42" } });
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith("42");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("stores nothing without a change", () => {
    const { onChange } = setup();
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onChange).not.toHaveBeenCalled();
  });
});
