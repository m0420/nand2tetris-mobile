// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "./symbol";
import { Grossansicht, Taste, Trenner } from "./taste";

const nichts = () => undefined;

export const zustaende = [
  {
    id: "tasten",
    darstellung: (
      <>
        <Taste label="Klammern" kappe="( )" onDruck={nichts} />
        <Taste label="nandOut" kappe="nandOut" onDruck={nichts} />
        <Trenner />
        <Taste
          label="Rückgängig"
          kappe={<Symbol name="undo" />}
          onDruck={nichts}
        />
        <Taste
          label="Bauteil einfügen"
          wort="Bauteil"
          kappe={<Symbol name="plus" />}
          onDruck={nichts}
        />
      </>
    ),
  },
  {
    id: "grossansicht",
    darstellung: (
      <Grossansicht
        label="Rückgängig machen"
        kappe={<Symbol name="undo" groesse="tab" />}
      />
    ),
  },
];
