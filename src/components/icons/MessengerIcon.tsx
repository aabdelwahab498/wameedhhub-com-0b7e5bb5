import type { SVGProps } from "react";

/**
 * Facebook Messenger official-style icon (lightning bubble).
 * Uses currentColor by default; pass `filled` to render the brand-blue gradient bubble.
 */
export function MessengerIcon({
  filled = false,
  className,
  ...props
}: SVGProps<SVGSVGElement> & { filled?: boolean }) {
  if (filled) {
    return (
      <svg viewBox="0 0 24 24" className={className} {...props} aria-hidden="true">
        <defs>
          <linearGradient id="msgr-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00B2FF" />
            <stop offset="60%" stopColor="#006AFF" />
            <stop offset="100%" stopColor="#A033FF" />
          </linearGradient>
        </defs>
        <path
          fill="url(#msgr-grad)"
          d="M12 2C6.3 2 2 6.24 2 11.7c0 2.86 1.18 5.34 3.1 7.04.16.14.26.34.27.55l.05 1.76c.02.56.6.93 1.11.7l1.96-.86c.16-.07.34-.08.5-.04 1 .27 2.06.42 3.01.42 5.7 0 10-4.24 10-9.7S17.7 2 12 2zm6 7.7-2.94 4.66a1.5 1.5 0 0 1-2.16.4l-2.34-1.75a.6.6 0 0 0-.72 0l-3.16 2.4c-.42.32-.97-.18-.69-.62l2.94-4.66a1.5 1.5 0 0 1 2.16-.4l2.34 1.75c.21.16.5.16.72 0l3.16-2.4c.42-.32.97.18.69.62z"
        />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      {...props}
      aria-hidden="true"
    >
      <path d="M12 2C6.3 2 2 6.24 2 11.7c0 2.86 1.18 5.34 3.1 7.04.16.14.26.34.27.55l.05 1.76c.02.56.6.93 1.11.7l1.96-.86c.16-.07.34-.08.5-.04 1 .27 2.06.42 3.01.42 5.7 0 10-4.24 10-9.7S17.7 2 12 2zm6 7.7-2.94 4.66a1.5 1.5 0 0 1-2.16.4l-2.34-1.75a.6.6 0 0 0-.72 0l-3.16 2.4c-.42.32-.97-.18-.69-.62l2.94-4.66a1.5 1.5 0 0 1 2.16-.4l2.34 1.75c.21.16.5.16.72 0l3.16-2.4c.42-.32.97.18.69.62z" />
    </svg>
  );
}
