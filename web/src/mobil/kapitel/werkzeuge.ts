import type { WerkzeugId } from "./typen";

/** Bildschirm, der eine Datei eines Werkzeugs öffnet. */
export type BildschirmId = "werkbank" | "werkzeug";

export const WERKZEUG_BILDSCHIRM: Record<WerkzeugId, BildschirmId> = {
  hdl: "werkbank",
  asm: "werkzeug",
  vm: "werkzeug",
  jack: "werkzeug",
};
