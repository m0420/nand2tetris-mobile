// CodeMirror highlighting. The keyword and chip lists are read from the files
// beside this one, including custom chips registered at runtime.
import {
  StreamLanguage,
  type StreamParser,
  type StringStream,
} from "@codemirror/language";
import { HdlLanguage } from "./hdl";
import { JackLanguage } from "./jack";
import { TstLanguage } from "./tst";
import { VmLanguage } from "./vm";

interface State {
  /** Block comment nesting depth. */
  comment: number;
}

type Tokenize = (stream: StringStream) => string | null;

/** Whitespace and comments, shared by all languages except cmp. */
function trivia(stream: StringStream, state: State): string | null | undefined {
  if (state.comment > 0) {
    if (stream.match("/*")) state.comment++;
    else if (stream.match("*/")) state.comment--;
    else if (!stream.match(/^[^/*]+/)) stream.next();
    return "comment";
  }
  if (stream.eatSpace()) return null;
  if (stream.match("/*")) {
    state.comment = 1;
    return "comment";
  }
  if (stream.match("//")) {
    stream.skipToEnd();
    return "comment";
  }
  return undefined;
}

function language(tokenize: Tokenize) {
  const parser: StreamParser<State> = {
    // For commenting lines in and out.
    languageData: { commentTokens: { line: "//" } },
    startState: () => ({ comment: 0 }),
    token(stream, state) {
      const skipped = trivia(stream, state);
      return skipped === undefined ? tokenize(stream) : skipped;
    },
  };
  return StreamLanguage.define(parser);
}

const word = (
  stream: StringStream,
  pattern: RegExp,
  ...lists: string[][]
): string | null | undefined => {
  const match = stream.match(pattern) as RegExpMatchArray | null;
  if (!match) return undefined;
  return lists.some((list) => list.includes(match[0])) ? "keyword" : null;
};

/** Consume one character the grammar does not know. */
const unknown = (stream: StringStream) => {
  stream.next();
  return "invalid";
};

const hdl = language((stream) => {
  const match = stream.match(/^[a-zA-Z][a-zA-Z0-9]*/) as RegExpMatchArray;
  if (match) {
    const [name] = match;
    if (HdlLanguage.keywords.includes(name)) return "keyword";
    if (HdlLanguage.chips.includes(name)) return "typeName";
    return name === "true" || name === "false" ? "atom" : null;
  }
  if (stream.match(/^[{}()[\]<>;:,.]/)) return null;
  if (stream.match(/^=+/)) return "operator";
  if (stream.match(/^@\s*[a-zA-Z_$][\w$]*/)) return "meta";
  if (stream.match(/^0[xX][0-9a-fA-F]+/) || stream.match(/^\d+(\.\.\d+)?/)) {
    return "number";
  }
  if (stream.match(/^"(?:[^"\\]|\\.)*"/) || stream.match(/^'[^\\']'/)) {
    return "string";
  }
  // The start of a comment, a string or a directive still being typed is
  // not wrong yet: only what can never be valid is marked.
  if (stream.match(/^[/"'@]$/)) return null;
  return unknown(stream);
});

const tst = language((stream) => {
  if (stream.match(/^%[BDSX]\d+\.\d+\.\d+/) || stream.match("ROM32K")) {
    return "keyword";
  }
  const name = word(stream, /^[a-zA-Z-]+/, TstLanguage.keywords);
  if (name !== undefined) return name;
  if (stream.match(/^(%X[0-9a-fA-F]+|(%D)?\d+|%B[01]+)/)) return "number";
  if (stream.match("<>") || stream.match(/^[[\].]/)) return "operator";
  if (stream.match(/^"(?:[^"\\]|\\.)*"/)) return "string";
  if (stream.match(/^[{};:!,]/)) return null;
  return unknown(stream);
});

const asm = language((stream) => {
  if (stream.match(/^[@()]/)) return "operator";
  const before = stream.string.charAt(stream.pos - 1);
  if (before === "@" && stream.match(/^[^\s/]+/)) return "keyword";
  if (before === "(" && stream.match(/^[^)\s]+(?=\))/)) return "keyword";
  stream.next();
  return null;
});

const vm = language((stream) => {
  if (stream.match("if-goto")) return "keyword";
  const name = word(stream, /^[_a-zA-Z][_a-zA-Z0-9.$]*/, VmLanguage.keywords);
  if (name !== undefined) return name;
  if (stream.match(/^\d+/)) return "number";
  stream.next();
  return null;
});

const jack = language((stream) => {
  const name = word(stream, /^[a-zA-Z_]\w*/, JackLanguage.keywords);
  if (name !== undefined) return name;
  if (stream.match(/^\d+/)) return "number";
  if (stream.match(/^"[^"]*"/)) return "string";
  stream.next();
  return null;
});

const cmp = language((stream) => {
  if (stream.match(/^\d+\+?/)) return "number";
  if (!stream.match(/^[a-z_$][\w$]*/)) stream.next();
  return null;
});

export const CODEMIRROR_LANGUAGES: Record<
  string,
  StreamLanguage<State> | undefined
> = { hdl, tst, asm, vm, jack, cmp };
