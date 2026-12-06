import { displayLocale } from "../format";
import { copy } from "../copy";
import { atlasBrand } from "../brand";
import { slot } from "../appearance";
import { Nav, Container } from "../primitives/bootstrap";
import { ResearchLink } from "../primitives/ResearchContent";
import { AtlasSearchForm } from "../patterns/ResearchForms";
import { routes } from "../navigation";
export function AtlasShell({
  demo,
  children,
}: {
  demo: boolean;
  children: React.ReactNode;
}) {
  return (
    <html lang={displayLocale}>
      <body data-ui="AtlasShell">
        <ResearchLink
          control="skip-to-research"
          presentation="skipLink"
          href="#main"
        >
          {copy.skipToContent}
        </ResearchLink>
        {demo && (
          <aside data-ui="DemonstrationBanner" {...slot("demonstrationBanner")}>
            {copy.demonstrationBanner}
          </aside>
        )}
        {children}
      </body>
    </html>
  );
}

export function AtlasNavigation() {
  return (
<header data-ui="AtlasNavigation" {...slot("masthead")}>
          <Container
            as="nav"
            aria-label={copy.mainNavigationLabel}
            {...slot("mastheadNavigation")}
          >
            <ResearchLink
              control="open-atlas-brand"
              presentation="brandLink"
              href={routes.atlas}
            >
              {atlasBrand.name}
            </ResearchLink>
            <Nav {...slot("mainNavigationLinks")}>
              <ResearchLink control="open-discovery-atlas" href={routes.atlas}>
                {copy.atlasNavigationLink}
              </ResearchLink>
              <ResearchLink control="open-race-selector" href={routes.races}>{copy.racePage.find}</ResearchLink>
              <ResearchLink
                control="open-atlas-methodology"
                href={routes.methodology}
              >
                {copy.methodologyNavigationLink}
              </ResearchLink>
            </Nav>
            <AtlasSearchForm placement="navigation" />
          </Container>
        </header>
  );
}
