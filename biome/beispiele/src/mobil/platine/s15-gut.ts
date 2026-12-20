// Ein Zeitgeber ohne Zeiger- oder Berührungsbeginn ist kein langer Druck.
export const spaeter = (melde: () => void, warten: number) =>
  setTimeout(melde, warten);
