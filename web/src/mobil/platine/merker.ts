// Was die App nur einmal zeigt. Geht ein Merker verloren, erscheint es wieder.
const schluessel = (name: string) => `/mobil/${name}`;

export function gemerkt(name: string): boolean {
  return localStorage.getItem(schluessel(name)) !== null;
}

export function merke(name: string): void {
  try {
    localStorage.setItem(schluessel(name), "1");
  } catch {
    // Speicher voll: Dann erscheint es noch einmal.
  }
}
