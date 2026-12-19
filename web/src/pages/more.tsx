import { Trans } from "@lingui/react/macro";
import { useContext, useEffect } from "react";
import { Link } from "react-router-dom";
import { AppContext } from "../App.context";
import { PageContext } from "../Page.context";
import { GUIDE_LINKS } from "../shell/header";
import URLs, { TOOLS } from "../urls";

export const More = () => {
  const { settings } = useContext(AppContext);
  const { setTool } = useContext(PageContext);

  useEffect(() => {
    setTool(undefined);
  }, [setTool]);

  return (
    <div className="menu-page">
      <h2>
        <Trans>Tools</Trans>
      </h2>
      <ul className="entry-list">
        {Object.entries(TOOLS).map(([tool, name]) => (
          <li key={tool}>
            <Link role="button" className="outline" to={URLs[tool].href}>
              {name}
            </Link>
          </li>
        ))}
        <li>
          <Link role="button" className="outline" to={URLs["util"].href}>
            <Trans>Converter</Trans>
          </Link>
        </li>
      </ul>
      <h2>
        <Trans>Guide</Trans>
      </h2>
      <ul className="entry-list">
        {Object.entries(GUIDE_LINKS).map(([tool, pdf]) => (
          <li key={tool}>
            <a
              role="button"
              className="outline"
              href={import.meta.env.BASE_URL + pdf}
              target="_blank"
              rel="noreferrer"
            >
              {TOOLS[tool]}
            </a>
          </li>
        ))}
      </ul>
      <ul className="entry-list">
        <li>
          <button type="button" className="secondary" onClick={settings.open}>
            <Trans>Settings</Trans>
          </button>
        </li>
        <li>
          <Link role="button" className="secondary" to={URLs["about"].href}>
            <Trans>About</Trans>
          </Link>
        </li>
      </ul>
    </div>
  );
};

export default More;
