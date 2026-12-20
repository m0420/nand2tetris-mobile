import stile from "./serie.module.css";
// biome-ignore lint/suspicious/noShadowRestrictedNames: framework.md 4.4 nennt den Baustein <Symbol>
import { Symbol } from "./symbol";
import { Text } from "./text";

/** Die große Serienzahl in Gold neben ihrer Beschriftung. */
export function Serienzahl({ zahl, satz }: { zahl: number; satz: string }) {
  return (
    <p className={stile.zahl}>
      <Text art="title-large" farbe="gold">
        {zahl}
      </Text>{" "}
      <Text farbe="ink-2">{satz}</Text>
    </p>
  );
}

/** Eine Fußnote mit dem Baustand und daneben die Serie mit Flamme. */
export function Serienstand({
  stand,
  serie,
}: {
  stand: string;
  serie: string;
}) {
  return (
    <div className={stile.stand}>
      <Text art="footnote" farbe="ink-2">
        {stand}
      </Text>
      <span className={stile.flamme}>
        <Symbol name="flame" groesse="klein" />
        <Text art="footnote">{serie}</Text>
      </span>
    </div>
  );
}
