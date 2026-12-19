import { Trans } from "@lingui/react/macro";
import { useStateInitializer } from "@nand2tetris/components/react";
import {
  CompilationError,
  Span,
} from "@nand2tetris/simulator/languages/base.js";
import { type Grammar } from "ohm-js";
import { CSSProperties, lazy, Suspense, useContext } from "react";
import { AppContext } from "../App.context";
import { isTouchDevice } from "./touch";

import "./editor.scss";
import { Action } from "@nand2tetris/simulator/types";

const Monaco = lazy(() => import("./Monaco"));
const CodeMirror = lazy(() => import("./CodeMirror"));

export const ErrorPanel = ({ error }: { error?: CompilationError }) => {
  return error ? (
    <details className="ErrorPanel" open>
      <summary role="button" className="secondary">
        <Trans>Parse Error</Trans>
      </summary>
      <pre>
        <code>{error?.message}</code>
      </pre>
    </details>
  ) : (
    <></>
  );
};

const Textarea = ({
  value,
  onChange,
  language,
  disabled = false,
}: {
  value: string;
  onChange: Action<string>;
  language: string;
  disabled?: boolean;
}) => {
  const [text, setText] = useStateInitializer(value);
  return (
    <textarea
      data-testid={`editor-${language}`}
      disabled={disabled}
      value={text}
      onChange={(e) => {
        const value = e.target?.value;
        setText(value);
        onChange(value);
      }}
    />
  );
};

export interface Decoration {
  span: Span;
  cssClass: string;
}

export type HighlightType = "highlight" | "error";

export const Editor = ({
  className = "",
  style = {},
  disabled = false,
  value,
  error,
  onChange,
  onCursorPositionChange,
  grammar,
  language,
  path,
  highlight,
  highlightType = "highlight",
  customDecorations = [],
  dynamicHeight = false,
  alwaysRecenter = true,
  lineNumberTransform,
}: {
  className?: string;
  style?: CSSProperties;
  disabled?: boolean;
  value: string;
  path: string;
  error?: CompilationError;
  onChange: Action<string>;
  onCursorPositionChange?: (index: number) => void;
  grammar?: Grammar;
  language: string;
  highlight?: Span | number;
  highlightType?: HighlightType;
  customDecorations?: Decoration[];
  dynamicHeight?: boolean;
  alwaysRecenter?: boolean;
  lineNumberTransform?: (n: number) => string;
}) => {
  const { monaco } = useContext(AppContext);
  const touch = isTouchDevice();
  const props = {
    value,
    onChange,
    onCursorPositionChange,
    path,
    language,
    error,
    disabled,
    highlight,
    highlightType,
    customDecorations,
    dynamicHeight,
    alwaysRecenter,
    lineNumberTransform,
  };

  return (
    <div
      className={`Editor ${touch ? "touch" : ""} ${
        dynamicHeight ? "dynamic-height" : ""
      } ${className}`}
      style={style}
    >
      {touch ? (
        <Suspense fallback="Loading...">
          <CodeMirror {...props} />
          {/* Without hover, the message has to be on screen. */}
          <ErrorPanel error={error} />
        </Suspense>
      ) : monaco.canUse && monaco.wants ? (
        <Suspense fallback="Loading...">
          <Monaco {...props} />
        </Suspense>
      ) : (
        <>
          <Textarea
            value={value}
            onChange={onChange}
            language={language}
            disabled={disabled}
          />
          <ErrorPanel error={error} />
        </>
      )}
    </div>
  );
};
