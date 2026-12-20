import { useState } from "react";
import { type Auswahl, WerkbankMenue } from "./menue";

const nichts = () => undefined;

function Menue({ anfang, eigen }: { anfang: Auswahl; eigen?: boolean }) {
  const [offen, setOffen] = useState<Auswahl | undefined>(anfang);
  return (
    <WerkbankMenue
      chip={eigen ? "Mehrheit" : "Not"}
      offen={offen}
      skript=""
      vergleich=""
      eingebaut={false}
      hatEingebaut={!eigen}
      onWechsel={setOffen}
      onBauteile={nichts}
      onSuchen={nichts}
      onEingebaut={nichts}
      onZuruecksetzen={nichts}
      onTeilen={nichts}
      onAndererTest={nichts}
      onLoeschen={eigen ? nichts : undefined}
    />
  );
}

export const zustaende = [
  { id: "kurs-chip", darstellung: <Menue anfang="menue" /> },
  { id: "eigener-chip", darstellung: <Menue anfang="menue" eigen /> },
  {
    id: "eigener-chip-loeschen",
    darstellung: <Menue anfang="loeschen" eigen />,
  },
];
