import { act, render, renderHook, screen } from "@testing-library/react";
import ReactGA from "react-ga4";
import { describe, expect, it, vi } from "vitest";
import { startTracking, TrackingBanner, useTracking } from "./tracking";

vi.mock("./platform", () => ({ isNative: true }));
vi.mock("react-ga4", () => ({
  default: { initialize: vi.fn(), send: vi.fn(), event: vi.fn() },
}));

describe("tracking in the app", () => {
  it("never reaches Google Analytics, even with stored consent", () => {
    localStorage["/tracking/canTrack"] = "yes";
    const { result } = renderHook(() => useTracking());

    startTracking();
    act(() => result.current.accept());
    result.current.trackPage("/chip");
    result.current.trackEvent("action", "eval");

    expect(ReactGA.initialize).not.toHaveBeenCalled();
    expect(ReactGA.send).not.toHaveBeenCalled();
    expect(ReactGA.event).not.toHaveBeenCalled();
    localStorage.clear();
  });

  it("does not ask for consent", () => {
    render(<TrackingBanner />);

    expect(screen.queryByRole("button")).toBeNull();
  });
});
