import { Trans } from "@lingui/react/macro";
import type { ProgressData } from "@nand2tetris/components/stores/progress.store.js";
import {
  CompilationError,
  Span,
} from "@nand2tetris/simulator/languages/base.js";
import { CSSProperties, lazy, type Ref, Suspense } from "react";

import "./editor.scss";
import { Action } from "@nand2tetris/simulator/types";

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

export type HighlightType = "highlight" | "error";

/** What the workbench wants to know from, and offer in, the editor. */
export interface EditorAnschluss {
  /** ▶ in the keyboard row, and a long press on the key that hides it. */
  onTesten: () => void;
  /** The keyboard, the parts sheet or a line menu is in use. */
  onBearbeiten: (aktiv: boolean) => void;
  /** Teststände je Datei, für die Haken im Bauteil-Blatt. */
  teststaende: () => ProgressData["files"];
}

export interface EditorGriff {
  oeffneBauteile: () => void;
  oeffneSuche: () => void;
  zumFehler: () => void;
  /** Der Schaltplan schreibt durch den Editor: eine gemeinsame Historie. */
  ersetze: (text: string) => void;
  rueckgaengig: () => void;
  wiederholen: () => void;
}

export const Editor = ({
  className = "",
  style = {},
  disabled = false,
  value,
  error,
  onChange,
  onCursorPositionChange,
  language,
  path,
  highlight,
  highlightType = "highlight",
  dynamicHeight = false,
  alwaysRecenter = true,
  lineNumberTransform,
  werkbank,
  griff,
}: {
  className?: string;
  style?: CSSProperties;
  disabled?: boolean;
  value: string;
  path: string;
  error?: CompilationError;
  onChange: Action<string>;
  onCursorPositionChange?: (index: number) => void;
  language: string;
  highlight?: Span | number;
  highlightType?: HighlightType;
  dynamicHeight?: boolean;
  alwaysRecenter?: boolean;
  lineNumberTransform?: (n: number) => string;
  werkbank?: EditorAnschluss;
  griff?: Ref<EditorGriff>;
}) => {
  return (
    <div
      className={`Editor ${dynamicHeight ? "dynamic-height" : ""} ${className}`}
      style={style}
    >
      <Suspense fallback={<div className="papierschirm" aria-busy="true" />}>
        <CodeMirror
          value={value}
          onChange={onChange}
          onCursorPositionChange={onCursorPositionChange}
          path={path}
          language={language}
          error={error}
          disabled={disabled}
          highlight={highlight}
          highlightType={highlightType}
          alwaysRecenter={alwaysRecenter}
          lineNumberTransform={lineNumberTransform}
          werkbank={werkbank}
          griff={griff}
        />
        {/* HDL shows the message as a note at its line. */}
        {(language !== "hdl" || !error?.span) && <ErrorPanel error={error} />}
      </Suspense>
    </div>
  );
};
