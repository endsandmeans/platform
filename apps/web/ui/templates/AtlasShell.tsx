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
    <html lang="en">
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
        <header {...slot("masthead")}>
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
        <Container as="main" id="main" {...slot("mainContent")}>
          {children}
        </Container>
        <footer {...slot("footer")}>
          <Container {...slot("footerContents")}>
            {atlasBrand.name} <span>{copy.footerAtlasDescription}</span>
            <ResearchLink
              control="open-atlas-methodology"
              href={routes.methodology}
            >
              {copy.footerMethodologyLink}
            </ResearchLink>
          </Container>
        </footer>
      </body>
    </html>
  );
}
