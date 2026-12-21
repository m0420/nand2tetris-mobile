/**
 * Führt `lade` aus, sobald der Browser nichts zu tun hat, und lässt den
 * Wechsel in einen Bildschirm, dessen Code noch fehlt, nie auf das Netz oder die
 * Platte warten (R7, docs/design/theme.md). Gibt eine Funktion zurück, die den
 * Auftrag zurücknimmt.
 */
export function nachDemStart(lade: () => void): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(lade, { timeout: 2000 });
    return () => window.cancelIdleCallback(id);
  }
  // biome-ignore lint/plugin: S11: Frist für den Leerlauf (Safari kennt requestIdleCallback nicht), keine Bewegung und darf bei „Bewegung reduzieren“ nicht entfallen
  const id = window.setTimeout(lade, 500);
  return () => window.clearTimeout(id);
}
