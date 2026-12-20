import { Link } from "react-router-dom"; // FUND
import { ButtonBar } from "../../pico/button-bar"; // FUND
import Header from "../../shell/header"; // FUND
import { TabBar } from "../../shell/tabbar"; // FUND
import { Segments } from "../../shell/segments"; // FUND

export const spaet = () => import("../../shell/header"); // FUND
export { Link, ButtonBar, Header, TabBar, Segments };
