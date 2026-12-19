// Bundled, so icons also work offline and nothing is loaded from Google.
import "@material-symbols/font-400/outlined.css";
import "./icon.scss";

export const Icon = ({ name }: { name: string }) => {
  return <span className="material-symbols-outlined">{name}</span>;
};
