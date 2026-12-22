// Die eine Rückfrage vor allem, was sich nicht zurücknehmen lässt: ein Fenster
// mit einem Satz, dem zerstörenden Knopf und „Cancel“.
import type { ReactNode } from "react";
import type { EbeneProps } from "../ebenen/ebene";
import { Modal } from "../ebenen/modal";
import { Knopf } from "./knopf";
import stile from "./rueckfrage.module.css";
import { Stapel } from "./stapel";
import { Text } from "./text";

export function Rueckfrage({
  satz,
  knopf,
  onBestaetigen,
  children,
  ...fenster
}: Pick<EbeneProps, "id" | "offen" | "titel" | "onSchliessen"> & {
  satz: ReactNode;
  /** Was der zerstörende Knopf tut, z. B. „Delete“. */
  knopf: string;
  /** Schließt nicht selbst: Scheitert die Handlung, bleibt die Frage stehen. */
  onBestaetigen: () => void;
  /** Was zum Satz gehört, etwa warum nichts passiert ist. */
  children?: ReactNode;
}) {
  return (
    <Modal {...fenster} schliessKnopf="abbrechen">
      <Stapel abstand="4">
        <Text als="p">{satz}</Text>
        {children}
        <div className={stile.knopf}>
          <Knopf variante="zerstoerend" onDruck={onBestaetigen}>
            {knopf}
          </Knopf>
        </div>
      </Stapel>
    </Modal>
  );
}
