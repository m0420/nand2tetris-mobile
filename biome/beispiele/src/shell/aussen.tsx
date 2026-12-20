import "./aussen.css";
import { Link } from "react-router-dom";

export const Aussen = ({ f }: { f: () => void }) => (
  <button type="button" className="x" style={{}} onClick={f} onKeyDown={f}>
    Text <Link to="/">weiter</Link>
  </button>
);
