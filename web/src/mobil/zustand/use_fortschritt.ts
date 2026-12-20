// Der Lernfortschritt und der heutige Tag für die Bildschirme der App.
import { BaseContext } from "@nand2tetris/components/stores/base.context.js";
import {
  emptyProgress,
  type ProgressData,
  progressStore,
} from "@nand2tetris/components/stores/progress.store.js";
import { useContext, useEffect, useState } from "react";

export function useFortschritt() {
  const { fs } = useContext(BaseContext);
  const store = progressStore(fs);
  // Der Store gibt den geladenen Stand beim Abonnieren sofort heraus.
  const [fortschritt, setFortschritt] = useState<ProgressData>(() => {
    let stand = emptyProgress();
    store.data
      .subscribe((daten) => {
        stand = daten;
      })
      .unsubscribe();
    return stand;
  });
  useEffect(() => {
    const abo = store.data.subscribe(setFortschritt);
    return () => abo.unsubscribe();
  }, [store]);

  // Kommt die App an einem anderen Tag zurück, zählt die Serie neu.
  const [heute, setHeute] = useState(store.today);
  useEffect(() => {
    const pruefe = () => setHeute(store.today());
    document.addEventListener("visibilitychange", pruefe);
    return () => document.removeEventListener("visibilitychange", pruefe);
  }, [store]);

  return { fortschritt, heute };
}
