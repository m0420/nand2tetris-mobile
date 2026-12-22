// Die Namen der Abzeichen. `components/` kennt nur die `id`: Dort gibt es kein
// Lingui (DEVELOPMENT.md, „Internationalization“).
import { i18n, type MessageDescriptor } from "@lingui/core";
import { msg } from "@lingui/core/macro";

/** Nennt, was gebaut wurde, nie wie. Jede id aus `BADGES` steht hier. */
export const ABZEICHEN_TEXTE: Record<string, MessageDescriptor> = {
  "first-green": msg`First green`,
  gates: msg`Chapter 1: logic gates`,
  alu: msg`ALU`,
  ram16k: msg`RAM16K`,
  "hack-program": msg`First Hack program`,
  cpu: msg`CPU`,
  computer: msg`Computer`,
  assembler: msg`Assembler`,
  "vm-1": msg`VM translator, part 1`,
  "vm-2": msg`VM translator, part 2`,
  "compiler-1": msg`Compiler, part 1`,
  "compiler-2": msg`Compiler, part 2`,
  os: msg`Operating system`,
  "streak-7": msg`Seven days in a row`,
};

export const abzeichenTitel = (id: string): string =>
  ABZEICHEN_TEXTE[id] ? i18n._(ABZEICHEN_TEXTE[id]) : id;
