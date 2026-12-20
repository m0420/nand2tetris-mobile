import { t } from "@lingui/core/macro";
import {
  createContext,
  type ReactNode,
  type TouchEvent,
  useContext,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { PageContext } from "../Page.context";

const SWIPE_DISTANCE = 60;
// Longer touches are text selection or dragging, not a swipe.
const SWIPE_TIME = 600;

/** Whether the phone layout applies. The breakpoint lives in pages/page.scss. */
export function isMobileLayout() {
  return (
    getComputedStyle(document.documentElement)
      .getPropertyValue("--layout-mobile")
      .trim() === "1"
  );
}

function onResize(notify: () => void) {
  window.addEventListener("resize", notify);
  return () => window.removeEventListener("resize", notify);
}

export function useMobileLayout() {
  return useSyncExternalStore(onResize, isMobileLayout);
}

/** The bar above the tab bar that holds the run controls on phones. */
export const DockContext = createContext<HTMLElement | null>(null);

/**
 * Renders its children in place on the desktop, and in the dock on phones.
 * `show` hides a docked entry whose panel is not the current one.
 */
export const Dock = ({
  children,
  show = true,
}: {
  children: ReactNode;
  show?: boolean;
}) => {
  const mobile = useMobileLayout();
  const dock = useContext(DockContext);
  const [more, setMore] = useState(false);

  if (!mobile || !dock) return <>{children}</>;

  return createPortal(
    <div className={`dock-item ${more ? "more" : ""}`} hidden={!show}>
      {children}
      <button
        type="button"
        className="dock-more outline secondary"
        aria-expanded={more}
        aria-label={t`More controls`}
        onClick={() => setMore(!more)}
      >
        ⋯
      </button>
    </div>,
    dock,
  );
};

export interface Segment {
  id: string;
  label: ReactNode;
  content: ReactNode;
  /** Panels that exist only in the phone layout. */
  mobileOnly?: boolean;
}

/** A swipe that starts here scrolls or edits, so it must not switch panels. */
function ownsHorizontalDrag(target: Element, container: Element) {
  for (
    let element: Element | null = target;
    element && element !== container;
    element = element.parentElement
  ) {
    if (element.matches("input, textarea, select")) return true;
    const { overflowX } = getComputedStyle(element);
    if (
      (overflowX === "auto" || overflowX === "scroll") &&
      element.scrollWidth > element.clientWidth + 1
    ) {
      return true;
    }
  }
  return false;
}

/**
 * A tool page as a set of panels. The desktop lays all of them out in the page
 * grid. Phones show one (two side by side in landscape), picked with the
 * segmented control or by swiping.
 */
export const SegmentedPage = ({
  className,
  segments: allSegments,
  active,
  onChange,
  children,
}: {
  className: string;
  segments: Segment[];
  active: string;
  onChange: (id: string) => void;
  children?: ReactNode;
}) => {
  const { title } = useContext(PageContext);
  const mobile = useMobileLayout();
  // Mobile-only panels are left out of the desktop document entirely.
  const segments = mobile
    ? allSegments
    : allSegments.filter(({ mobileOnly }) => !mobileOnly);
  const start = useRef<{ x: number; y: number; time: number }>(undefined);

  const index = Math.max(
    0,
    segments.findIndex(({ id }) => id === active),
  );
  // The second panel in landscape.
  const beside = index === segments.length - 1 ? index - 1 : index + 1;

  const onTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    const target = event.target as Element;
    start.current = undefined;
    // Portals (the dock) bubble here through React without being inside.
    if (
      event.touches.length !== 1 ||
      !event.currentTarget.contains(target) ||
      ownsHorizontalDrag(target, event.currentTarget)
    ) {
      return;
    }
    const { clientX: x, clientY: y } = event.touches[0];
    start.current = { x, y, time: event.timeStamp };
  };

  const onTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const from = start.current;
    start.current = undefined;
    if (!from || event.timeStamp - from.time > SWIPE_TIME) return;
    const dx = event.changedTouches[0].clientX - from.x;
    const dy = event.changedTouches[0].clientY - from.y;
    if (Math.abs(dx) < SWIPE_DISTANCE || Math.abs(dx) < 2 * Math.abs(dy)) {
      return;
    }
    const next = segments[index + (dx < 0 ? 1 : -1)];
    if (next) onChange(next.id);
  };

  return (
    <div className="segmented">
      {title && <div className="segments-title">{title}</div>}
      <div className="segments" role="tablist">
        {segments.map(({ id, label }, i) => (
          <button
            type="button"
            role="tab"
            key={id}
            aria-selected={i === index}
            onClick={() => onChange(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div
        className={className}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {segments.map(({ id, content }, i) => (
          <div
            key={id}
            data-segment={id}
            className={[
              "segment",
              i === index ? "on" : "",
              i === beside ? "beside" : "",
            ].join(" ")}
          >
            {content}
          </div>
        ))}
        {children}
      </div>
    </div>
  );
};
