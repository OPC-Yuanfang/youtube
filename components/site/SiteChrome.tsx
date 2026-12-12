// The site's chrome: one header row and one footer, shared by every page.
// The words the chrome itself writes (skip link, menu, contact) come from
// lib/ui-strings; the data (brand mark, nav, footer groups, note) comes from
// lib/site-config.json. Both render the kit's Header/Footer, so the geometry
// is the platform's and the palette this site's.
"use client";
import { usePathname } from "next/navigation";
import { Brand, Footer, Header } from "../Layout";
import { uiStringsFor, formatMessage } from "../../lib/ui-strings";
import type { Route, SiteConfig } from "../../lib/content";

type ChromeProps = { route: Route; config: SiteConfig; currentPath?: string };

const brandNameOf = (config: SiteConfig): string =>
  config.brandName ?? "Youtube 缩略图";

export function SiteHeader({ route, config, currentPath }: ChromeProps) {
  // aria-current comes from the router's own path; a page may still pass
  // currentPath explicitly (static pages built outside the router).
  const pathname = usePathname();
  const path = currentPath ?? pathname ?? route.path;
  const t = uiStringsFor(config.language);
  const brandName = brandNameOf(config);
  // The visible header strip is config.nav, exactly as the config lists it.
  const links = config.nav.map((link) => (
    <a key={link.href} href={link.href} aria-current={path === link.href ? "page" : undefined}>
      {link.label}
    </a>
  ));
  // The approved drawing keeps a contact entry in the row even when the nav
  // list carries only the home link (which Header drops as the brand's twin).
  if (!config.nav.some((link) => link.href === "/contact/")) {
    links.push(
      <a key="/contact/" href="/contact/" aria-current={path === "/contact/" ? "page" : undefined}>
        {t.navContact}
      </a>,
    );
  }
  return (
    <>
      <a className="skip-link" href="#main">{t.skipToContent}</a>
      <Header
        brand={
          <Brand
            name={brandName}
            logo={config.brandLogo ? <img src={config.brandLogo} alt="" width={26} height={26} /> : undefined}
          />
        }
        links={links}
        menuLabel={t.menuLabel}
      />
    </>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  const t = uiStringsFor((config as unknown as { language?: string }).language);
  const brandName = brandNameOf(config);
  return (
    <Footer
      smallprint={
        <p>
          {formatMessage(t.footerCopyright, { year: String(new Date().getFullYear()), brand: brandName })}
          {" · "}
          {config.footerNote}
          {config.lastUpdated ? (
            <>
              {" · "}
              <time dateTime={config.lastUpdated}>{formatMessage(t.footerUpdated, { date: config.lastUpdated })}</time>
            </>
          ) : null}
        </p>
      }
    >
      {(config.footerGroups ?? []).map((group) => (
        <nav key={group.title} className="ss-footer-group" aria-label={group.title}>
          <h2>{group.title}</h2>
          <ul>
            {group.links.map((link) => (
              <li key={link.href}>
                <a href={link.href}>{link.label}</a>
              </li>
            ))}
          </ul>
        </nav>
      ))}
    </Footer>
  );
}
