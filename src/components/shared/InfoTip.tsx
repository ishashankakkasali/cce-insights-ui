import { useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

const TOOLTIP_WIDTH = 256;
const VIEWPORT_MARGIN = 8;

/**
 * An "i" icon that shows {@code text} on hover or keyboard focus, for a label or a table header.
 * The tooltip is drawn on document.body at the icon's screen position, so a scrolling table or a
 * card that clips its content cannot hide it.
 */
export function InfoTip({ text }: { text: string }) {
  const iconRef = useRef<HTMLSpanElement>(null);
  const [position, setPosition] = useState<{ left: number; top: number; below: boolean } | null>(null);

  const show = () => {
    const icon = iconRef.current?.getBoundingClientRect();
    if (!icon) return;
    const centred = icon.left + icon.width / 2 - TOOLTIP_WIDTH / 2;
    const left = Math.min(Math.max(centred, VIEWPORT_MARGIN), window.innerWidth - TOOLTIP_WIDTH - VIEWPORT_MARGIN);
    // Above the icon, unless it sits too close to the top of the window
    const below = icon.top < 120;
    setPosition({ left, top: below ? icon.bottom + 6 : icon.top - 6, below });
  };
  const hide = () => setPosition(null);

  return (
    <span
      ref={iconRef}
      tabIndex={0}
      role="button"
      aria-label={text}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      className="inline-flex cursor-help align-middle text-gray-400 hover:text-gray-600 focus:outline-none"
    >
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5">
        <path fillRule="evenodd" d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-7-4a1 1 0 1 1-2 0 1 1 0 0 1 2 0ZM9 9a.75.75 0 0 0 0 1.5h.253a.25.25 0 0 1 .244.304l-.459 2.066A1.75 1.75 0 0 0 10.747 15H11a.75.75 0 0 0 0-1.5h-.253a.25.25 0 0 1-.244-.304l.459-2.066A1.75 1.75 0 0 0 9.253 9H9Z" clipRule="evenodd" />
      </svg>
      {position &&
        createPortal(
          <span
            role="tooltip"
            style={{
              position: 'fixed',
              left: position.left,
              top: position.top,
              width: TOOLTIP_WIDTH,
              transform: position.below ? undefined : 'translateY(-100%)',
            }}
            className="pointer-events-none z-[1000] rounded-lg border border-gray-200 bg-gray-800 px-3 py-2 text-left text-xs font-normal normal-case leading-snug tracking-normal text-white shadow-lg"
          >
            {text}
          </span>,
          document.body,
        )}
    </span>
  );
}

/** A table header's label with its "i" definition beside it. */
export function HeaderWithInfo({ label, info }: { label: ReactNode; info: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      {label}
      <InfoTip text={info} />
    </span>
  );
}
