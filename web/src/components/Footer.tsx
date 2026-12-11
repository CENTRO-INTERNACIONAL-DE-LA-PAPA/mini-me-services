import type { ReactNode } from "react";
import cipLogo from "../assets/cip-logo.png";
import { RELEASES_URL, REPO_URL } from "../lib/releases";
import { Wordmark } from "./Wordmark";

const CIP_URL = "https://cipotato.org";

const LINK_GROUPS: {
  title: string;
  links: { label: string; href: string }[];
}[] = [
  {
    title: "Get Mini-Me",
    links: [
      { label: "Download", href: "#download" },
      { label: "All versions", href: RELEASES_URL },
    ],
  },
  {
    title: "Project",
    links: [
      { label: "Source code", href: REPO_URL },
      { label: "Report a problem", href: `${REPO_URL}/issues` },
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto max-w-[1120px] px-4 sm:px-8">
        <div className="flex flex-wrap justify-between gap-x-16 gap-y-10 py-12">
          <div>
            <a
              href="#top"
              className="inline-block text-ink"
              aria-label="Mini-Me home"
            >
              <Wordmark height={32} />
            </a>
            <p className="mt-3 text-ui text-ink-2">
              Powered by a potato from the{" "}
              <FooterLink href={CIP_URL} inline>
                International Potato Center
              </FooterLink>
            </p>
          </div>

          <nav className="flex gap-16">
            {LINK_GROUPS.map((group) => (
              <div key={group.title}>
                <h2 className="font-sans text-ui font-medium text-ink">
                  {group.title}
                </h2>
                <ul className="mt-3 flex flex-col gap-2 text-meta">
                  {group.links.map((link) => (
                    <li key={link.label}>
                      <FooterLink href={link.href}>{link.label}</FooterLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-6 border-t border-line py-6">
          <p className="text-meta text-ink-muted">
            Mini-Me is free software, released under the{" "}
            <FooterLink href={`${REPO_URL}/blob/main/LICENSE`} inline>
              GPL-3.0 licence
            </FooterLink>
            .
          </p>
          <a href={CIP_URL} aria-label="International Potato Center and CGIAR">
            {/* Placeholder: the full-colour logo stands in until the one-colour version is supplied. */}
            <img src={cipLogo} alt="" className="h-10" />
          </a>
        </div>
      </div>
    </footer>
  );
}

interface FooterLinkProps {
  href: string;
  /** A link inside a sentence, underlined so it stands out from the words around it. */
  inline?: boolean;
  children: ReactNode;
}

function FooterLink({ href, inline, children }: FooterLinkProps) {
  const look = inline
    ? "whitespace-nowrap text-ink underline decoration-ink/25 hover:decoration-ink"
    : "text-ink-2 hover:text-ink hover:underline";
  return (
    <a
      href={href}
      className={`underline-offset-4 transition-colors duration-150 ${look}`}
    >
      {children}
    </a>
  );
}
