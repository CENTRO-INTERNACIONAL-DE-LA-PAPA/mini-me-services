import type { ReactNode } from "react";

/** `text` with every "Mini-Me" (and "Mini-Mes") kept on one line, so a line never breaks at the
 * name's hyphen. */
export function keepName(text: string): ReactNode[] {
  return text.split(/(Mini-Mes?)/).map((part, i) =>
    i % 2 === 1 ? (
      <span key={i} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  );
}
