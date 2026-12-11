// The site's chrome: one header row and one footer, shared by every page.
// The words the chrome itself writes (skip link, menu, contact) come from
// lib/ui-strings; the data (brand mark, nav, footer groups, note) comes from
// lib/site-config.json. Both render the kit's Header/Footer, so the geometry
// is the platform's and the palette this site's.
import { Brand, Footer, Header } from "../Layout";
import { uiStringsFor, formatMessage } from "../../lib/ui-strings";
import type { Route, SiteConfig } from "../../lib/content";

type ChromeProps = { route: Route; config: SiteConfig };

type NavLink = { label: string; href: string };

const brandNameOf = (config: SiteConfig): string =>
  (config as unknown as { brandName?: string }).brandName ?? "Youtube 缩略图";

const navOf = (config: SiteConfig): NavLink[] =>
  (config as unknown as { nav?: NavLink[] }).nav ?? [];

export function SiteHeader({ route, config }: ChromeProps) {
  const t = uiStringsFor((config as unknown as { language?: string }).language);
  const brandName = brandNameOf(config);
  const nav = navOf(config);
  const links = nav.map((link) => (
    <a key={link.href} href={link.href} aria-current={route.path === link.href ? "page" : undefined}>
      {link.label}
    </a>
  ));
  // The approved drawing keeps a contact entry in the row even when the nav
  // list carries only the home link (which Header drops as the brand's twin).
  if (!nav.some((link) => link.href === "/contact/")) {
    links.push(
      <a key="/contact/" href="/contact/" aria-current={route.path === "/contact/" ? "page" : undefined}>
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
