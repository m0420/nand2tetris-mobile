import { Trans } from "@lingui/react/macro";
import { useContext, useEffect } from "react";
import { PageContext } from "../Page.context";

/** Placeholder until the videos and specifications arrive. */
export const Learn = () => {
  const { setTool } = useContext(PageContext);

  useEffect(() => {
    setTool(undefined);
  }, [setTool]);

  return (
    <div className="menu-page">
      <h2>
        <Trans>Learn</Trans>
      </h2>
    </div>
  );
};

export default Learn;
