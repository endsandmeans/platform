import { atlasBrand } from "../brand";
import { slot } from "../appearance";
import { Container } from "../primitives/bootstrap";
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
    <div data-ui="AtlasShell">
      <ResearchLink
        control="skip-to-research"
        presentation="skipLink"
        href="#main"
      >
        Skip to research
      </ResearchLink>
      {demo && (
        <aside data-ui="DemonstrationBanner" {...slot("demonstrationBanner")}>
          Demonstration mode · All records shown are synthetic.
        </aside>
      )}
      <header {...slot("masthead")}>
        <Container
          as="nav"
          aria-label="Main navigation"
          {...slot("mastheadNavigation")}
        >
          <ResearchLink
            control="open-atlas-brand"
            presentation="brandLink"
            href={routes.atlas}
          >
            {atlasBrand.name}
          </ResearchLink>
          <div {...slot("mainNavigationLinks")}>
            <ResearchLink control="open-discovery-atlas" href={routes.atlas}>
              Atlas
            </ResearchLink>
            <ResearchLink
              control="open-atlas-methodology"
              href={routes.methodology}
            >
              Methodology
            </ResearchLink>
          </div>
          <AtlasSearchForm placement="navigation" />
        </Container>
      </header>
      <Container as="main" id="main" {...slot("mainContent")}>
        {children}
      </Container>
      <footer {...slot("footer")}>
        <Container {...slot("footerContents")}>
          {atlasBrand.name} <span>Public research atlas</span>
          <ResearchLink
            control="open-atlas-methodology"
            href={routes.methodology}
          >
            Evidence &amp; methodology
          </ResearchLink>
        </Container>
      </footer>
    </div>
  );
}
