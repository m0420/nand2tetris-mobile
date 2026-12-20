import { Trans } from "@lingui/react/macro";
import { BaseContext } from "@nand2tetris/components/stores/base.context.js";
import { useContext, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { LAST_ROUTE_KEY, TOOLS } from "../urls";
import { useMobileLayout } from "./segments";

function isToolRoute(path: string) {
  return path === "/util" || Object.hasOwn(TOOLS, path.slice(1));
}

/** The phone navigation. Hidden on the desktop, which keeps the header. */
const TabBar = () => {
  const { pathname } = useLocation();
  const { setStatus } = useContext(BaseContext);
  const mobile = useMobileLayout();

  useEffect(() => {
    if (mobile && isToolRoute(pathname)) {
      localStorage.setItem(LAST_ROUTE_KEY, pathname);
    }
  }, [mobile, pathname]);

  const last = localStorage.getItem(LAST_ROUTE_KEY) ?? "";
  const workshop = isToolRoute(pathname)
    ? pathname
    : isToolRoute(last)
      ? last
      : "/chip";

  const tabs = [
    {
      to: "/projects",
      label: <Trans>Projects</Trans>,
      current: pathname === "/projects",
    },
    {
      to: workshop,
      label: <Trans>Workshop</Trans>,
      current: isToolRoute(pathname),
    },
    {
      to: "/learn",
      label: <Trans>Learn</Trans>,
      current: pathname === "/learn",
    },
    {
      to: "/more",
      label: <Trans>More</Trans>,
      current: pathname === "/more" || pathname === "/about",
    },
  ];

  return (
    <nav className="tabbar">
      {tabs.map(({ to, label, current }, i) => (
        <Link
          key={i}
          to={to}
          aria-current={current ? "page" : undefined}
          onClick={() => setStatus("")}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
};

export default TabBar;
