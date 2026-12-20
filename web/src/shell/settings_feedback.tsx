import { Trans } from "@lingui/react/macro";
import { useReducer } from "react";
import { FeedbackSetting, isEnabled, setEnabled } from "./feedback";

export const SettingsFeedback = () => {
  const [, redraw] = useReducer((n: number) => n + 1, 0);

  const toggle = (setting: FeedbackSetting) => (
    <input
      type="checkbox"
      role="switch"
      checked={isEnabled(setting)}
      onChange={(e) => {
        setEnabled(setting, e.target.checked);
        redraw();
      }}
    />
  );

  return (
    <>
      <dt>
        <Trans>Feedback</Trans>
      </dt>
      <dd>
        <label>
          {toggle("haptics")}
          <Trans>Haptics</Trans>
        </label>
        <label>
          {toggle("animations")}
          <Trans>Animations</Trans>
        </label>
      </dd>
    </>
  );
};
