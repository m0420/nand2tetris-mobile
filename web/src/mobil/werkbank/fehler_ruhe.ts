// Übersetzen erst nach Ruhe, und nur das Ergebnis des gültigen Texts zählt.
// Der Text ändert sich bei jedem Tastendruck; ein Ergebnis, das zu einem
// älteren Text gehört, wird verworfen und nie mit dem neuen verrechnet
// (n-nachbesserung.md, N2).

/** So lange darf der Text ruhen, bevor übersetzt wird. */
export const RUHE_MS = 500;

/** Ob der Text schon übersetzt ist, und das Ergebnis genau dieses Texts. */
export type Stand<R> =
  | { art: "wartet" }
  | { art: "gilt"; text: string; ergebnis: R };

export class RuhigeUebersetzung<R> {
  private neuester: string | undefined;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly uebersetze: (text: string) => Promise<R>,
    private readonly meldeStand: (stand: Stand<R>) => void,
  ) {}

  /** Der Text hat sich geändert; übersetzt wird nach `ruhe` ms ohne Änderung. */
  plane(text: string, ruhe = RUHE_MS) {
    this.neuester = text;
    clearTimeout(this.timer);
    this.meldeStand({ art: "wartet" });
    if (ruhe <= 0) this.starte();
    else this.timer = setTimeout(() => this.starte(), ruhe);
  }

  /** Übersetzt jetzt, wenn noch etwas wartet; ein Test oder ein Wechsel braucht es. */
  spuele() {
    if (this.timer !== undefined) this.starte();
  }

  /** Verwirft, was wartet. */
  verwirf() {
    clearTimeout(this.timer);
    this.timer = undefined;
    this.neuester = undefined;
  }

  private starte() {
    clearTimeout(this.timer);
    this.timer = undefined;
    const text = this.neuester;
    if (text === undefined) return;
    void this.uebersetze(text).then((ergebnis) => {
      // Ein Ergebnis zu einem älteren Text kommt zu spät.
      if (text === this.neuester && this.timer === undefined) {
        this.meldeStand({ art: "gilt", text, ergebnis });
      }
    });
  }
}
