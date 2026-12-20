import { vi } from "vitest";

// A textarea in place of CodeMirror, so that tests can type into it.
vi.mock("./CodeMirror", () => ({
  default: (props: {
    language: string;
    value: string;
    onChange: (value: string) => void;
  }) => (
    <textarea
      data-testid={`editor-${props.language}`}
      onChange={(e) => props.onChange(e.target.value)}
      value={props.value}
    />
  ),
}));

export {};
