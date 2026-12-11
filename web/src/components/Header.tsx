import { Download } from "lucide-react";
import { ButtonLink } from "./Button";
import { ICON } from "./icon";
import { Wordmark } from "./Wordmark";

export function Header() {
  return (
    <header className="flex h-20 items-center justify-between">
      <a
        href="#top"
        className="relative -top-0.75 text-ink"
        aria-label="Mini-Me home"
      >
        <Wordmark height={26} />
      </a>
      <ButtonLink href="#download" variant="secondary" size="sm">
        <Download {...ICON} />
        Download
      </ButtonLink>
    </header>
  );
}
