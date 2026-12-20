import { Navigationsleiste } from "../ui/navigationsleiste";

export function Gut({ titel }: { titel: string }) {
  document.title = titel;
  return (
    <svg aria-label={titel}>
      <title>{titel}</title>
      <Navigationsleiste titel={titel} />
    </svg>
  );
}

export const karte = (title: string) => ({ title });
