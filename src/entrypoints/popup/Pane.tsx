import { type ReactNode, useId } from 'react';

// Content shown beside the list of sections. Rows are separated by lines
// rather than boxed, and padded per row, so the lines and the hover tint run
// edge to edge. A section's title is already marked in the list, so it only
// names the content for screen readers; `heading` shows it, for a group in
// the settings, as tall as a section down the side (40px), like each row (40px
// with its line), so the two line up.
export function Pane({
  title,
  heading = false,
  children,
}: {
  title: string;
  heading?: boolean;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section
      aria-label={heading ? undefined : title}
      aria-labelledby={heading ? id : undefined}
    >
      {heading && (
        <h2
          id={id}
          className="flex h-10 items-end px-4 pb-1.5 text-xs font-semibold tracking-wide text-base-content/70 uppercase"
        >
          {title}
        </h2>
      )}
      <div className="*:border-b *:border-base-300">{children}</div>
    </section>
  );
}
