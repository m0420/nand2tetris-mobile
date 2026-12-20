import { type JSX, lazy } from "react";

const Chip = lazy(() => import("./pages/chip"));
const CPU = lazy(() => import("./pages/cpu"));
const ASM = lazy(() => import("./pages/asm"));
const BITMAP = lazy(() => import("./pages/bitmap"));
const VM = lazy(() => import("./pages/vm"));
const Compiler = lazy(() => import("./pages/compiler"));
const Util = lazy(() => import("./pages/util"));
const About = lazy(() => import("./pages/about"));

export interface URL {
  href: string;
  tool?: string;
  target: JSX.Element;
}

/** Die alten Werkzeugseiten; der Schlüssel ist der Name im `werkzeug`-Stapel. */
const URLs: Record<string, URL> = {
  chip: { href: "/chip", tool: "chip", target: <Chip /> },
  cpu: { href: "/cpu", tool: "cpu", target: <CPU /> },
  asm: { href: "/asm", tool: "asm", target: <ASM /> },
  vm: { href: "/vm", tool: "vm", target: <VM /> },
  compiler: { href: "/compiler", tool: "compiler", target: <Compiler /> },
  bitmap: { href: "/bitmap", tool: "bitmap", target: <BITMAP /> },
  util: { href: "/util", target: <Util /> },
  about: { href: "/about", target: <About /> },
};

export default URLs;
