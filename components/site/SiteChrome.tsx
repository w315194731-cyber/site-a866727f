import Link from "next/link";
import { AccountSlot } from "@/components/native/AccountSlot";
import { siteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";

function isCurrent(href: string, currentPath: string) {
  if (href === "/") return currentPath === "/";
  return currentPath === href || currentPath === href.replace(/\/$/, "");
}

/** The site's header: brand, one row of nav, the account at the right. */
export function SiteHeader({ currentPath = "/" }: { currentPath?: string }) {
  const s = uiStringsFor(siteConfig.language);
  const nav = siteConfig.nav ?? [];

  return (
    <header className="mx-header">
      <a className="mx-skip" href="#main">
        {s.skipToContent}
      </a>
      <div className="mx-header-inner">
        <Link className="mx-brand" href="/">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={siteConfig.brandLogo ?? "/brand/logo.svg"} alt="" width={30} height={30} />
          <span>{siteConfig.brandName}</span>
        </Link>

        <nav className="mx-nav" aria-label={s.navLabel}>
          {nav.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isCurrent(link.href, currentPath) ? "page" : undefined}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="mx-account">
          <AccountSlot language={siteConfig.language} />
        </div>

        <details className="mx-menu">
          <summary aria-label={s.menu}>
            <span className="mx-menu-bars" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          </summary>
          <div className="mx-menu-panel">
            <nav aria-label={s.navLabel}>
              {nav.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isCurrent(link.href, currentPath) ? "page" : undefined}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
            <AccountSlot language={siteConfig.language} layout="list" />
          </div>
        </details>
      </div>
    </header>
  );
}

/** The site's footer: the groups of pages, the smallprint, the credit. */
export function SiteFooter() {
  const s = uiStringsFor(siteConfig.language);
  const groups = siteConfig.footerGroups ?? [];
  const linked = new Set(groups.flatMap((group) => group.links.map((link) => link.href)));
  const extras = [
    { href: "/", label: s.home },
    { href: "/mock/", label: s.mock },
    { href: "/pricing/", label: s.pricing },
    { href: "/contact/", label: s.contact },
    { href: "/privacy/", label: s.privacy },
    { href: "/terms/", label: s.terms },
    { href: "/cookies/", label: s.cookies },
    { href: "/refund/", label: s.refund },
  ].filter((link) => !linked.has(link.href));

  return (
    <footer className="ss-footer mx-footer">
      <div className="mx-footer-inner">
        <div className="mx-footer-brand">
          <span className="mx-footer-name">{siteConfig.brandName}</span>
          <p className="ss-footer-note">{siteConfig.footerNote}</p>
        </div>
        <div className="mx-footer-groups">
          {groups.map((group) => (
            <div key={group.title} className="mx-footer-group">
              <h2>{group.title}</h2>
              <ul>
                {group.links.map((link) => (
                  <li key={link.href + link.label}>
                    <Link href={link.href}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {extras.length > 0 ? (
            <div className="mx-footer-group">
              <h2>{s.footerMore}</h2>
              <ul>
                {extras.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>
      <div className="mx-footer-small">
        <span>
          © {new Date().getFullYear()} {siteConfig.brandName}
        </span>
        <a href="https://shipsite.ai" rel="noreferrer noopener" target="_blank">
          {s.shipsiteCredit}
        </a>
      </div>
    </footer>
  );
}
