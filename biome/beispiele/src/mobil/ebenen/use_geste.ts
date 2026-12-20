// Die einzige Datei, die den langen Druck selbst erkennt (S15).
export const erkenne = (melde: () => void, warten: number) => ({
  onContextMenu: (e: Event) => e.preventDefault(),
  onPointerDown: () => setTimeout(melde, warten),
});
