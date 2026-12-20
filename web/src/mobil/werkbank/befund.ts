// Was die Statuszeile und die Kapsel im Fokus-Modus sagen.
import { i18n } from "@lingui/core";
import { plural, t } from "@lingui/core/macro";
import type { CompilationError } from "@nand2tetris/simulator/languages/base.js";
import type { StatusTon } from "../ui/statuszeile";
import { fehlertext, zeileAus } from "./fehlertexte";
import type { Testlauf } from "./testlauf";

export interface Befund {
  art: "bereit" | "laeuft" | "fertig" | "fehler";
  text: string;
  ton: StatusTon;
}

export function befundVon(
  lauf: Testlauf,
  fehler: CompilationError | undefined,
  chip: string,
): Befund {
  if (fehler) {
    const kurz = fehlertext(fehler.message, chip);
    const satz = typeof kurz === "string" ? kurz : i18n._(kurz);
    const zeile = fehler.span?.line ?? zeileAus(fehler.message);
    return {
      art: "fehler",
      text: zeile === undefined ? satz : t`Line ${zeile}: ${satz}`,
      ton: "rot",
    };
  }
  switch (lauf.art) {
    case "bereit":
    case "abgebrochen":
      return { art: "bereit", text: t`Not tested yet`, ton: "ruhig" };
    case "fehler":
      return { art: "bereit", text: lauf.meldung.text, ton: "rot" };
    case "laeuft": {
      if (!lauf.ergebnis) {
        return { art: "laeuft", text: t`Testing …`, ton: "ruhig" };
      }
      const zeile = lauf.zeile;
      const alle = lauf.ergebnis.soll.length;
      return {
        art: "laeuft",
        text: t`Testing … ${zeile} of ${alle}`,
        ton: "ruhig",
      };
    }
    case "fertig": {
      const { abweichend, bestanden, soll } = lauf.ergebnis;
      const alle = soll.length;
      if (bestanden) {
        return {
          art: "fertig",
          text: plural(alle, {
            one: "# row matches ✓",
            other: "All # rows match ✓",
          }),
          ton: "gruen",
        };
      }
      const erste = (abweichend[0] ?? -1) + 1;
      const falsch = abweichend.length;
      return {
        art: "fertig",
        text:
          falsch === 0
            ? t`The output does not match the *compare file*`
            : falsch === 1
              ? t`Row ${erste} differs`
              : t`${falsch} of ${alle} rows differ`,
        ton: "rot",
      };
    }
  }
}
