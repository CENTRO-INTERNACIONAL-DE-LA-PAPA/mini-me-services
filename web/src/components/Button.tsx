import type { AnchorHTMLAttributes } from "react";

interface Props extends AnchorHTMLAttributes<HTMLAnchorElement> {
  variant?: "default" | "secondary";
  /** `sm` sits in the header, `default` in cards, `lg` is the hero's one call to action. */
  size?: "sm" | "default" | "lg";
}

const VARIANTS = {
  default: "bg-ink text-white hover:bg-ink-hover",
  secondary: "bg-white text-ink border border-line hover:bg-fill",
};

const SIZES = {
  sm: "h-9 gap-2 rounded-lg px-3.5 text-ui font-medium",
  default: "h-10 gap-2 rounded-lg px-4 text-ui font-medium",
  lg: "h-14 gap-2.5 rounded-xl px-7 text-lg font-semibold",
};

export function ButtonLink({
  variant = "default",
  size = "default",
  className,
  ...props
}: Props) {
  return (
    <a
      className={`inline-flex shrink-0 items-center justify-center whitespace-nowrap transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${VARIANTS[variant]} ${SIZES[size]} ${className ?? ""}`}
      {...props}
    />
  );
}
