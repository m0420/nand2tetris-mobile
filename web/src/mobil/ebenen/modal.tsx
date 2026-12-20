import { Ebene, type EbeneProps } from "./ebene";

/** Kasten in der Mitte für eine Entscheidung oder Meldung. */
export function Modal({
  schliessKnopf,
  ...props
}: EbeneProps & { schliessKnopf?: "fertig" | "abbrechen" }) {
  return <Ebene {...props} art="modal" schliessKnopf={schliessKnopf} />;
}
