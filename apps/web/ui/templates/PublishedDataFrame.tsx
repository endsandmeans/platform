import type { ReactNode } from "react";
import type { SourcePointer } from "../../lib/queries/types";
import { sourceCitation } from "../citations";
import { CitedValue } from "../primitives/Citations";
import {
  PublishedDataScope,
  PublishedDataVersion,
} from "../primitives/PublishedDataVersion";
import { ResearchLink, MetricMethodLink } from "../primitives/ResearchContent";
import { Container } from "../primitives/bootstrap";
import { atlasBrand } from "../brand";
import { copy } from "../copy";
import { routes } from "../navigation";
import { slot } from "../appearance";

export function PublishedDataFrame({
  version,
  credits,
  children,
}: {
  version: string | null;
  credits: (SourcePointer & { attribution: string })[];
  children?: ReactNode;
}) {
  return (
    <PublishedDataScope version={version}>
      <Container
        as="main"
        id="main"
        data-ui="PublishedDataFrame"
        {...slot("mainContent")}
      >
        {children}
      </Container>
      <footer {...slot("footer")}>
        <Container {...slot("footerContents")}>
          {credits.length > 1 && <MetricMethodLink metric="attribution_order" />}
          {credits.map((c) => (
            <CitedValue
              key={c.attribution}
              value={c.attribution}
              citation={sourceCitation(c)}
            />
          ))}
          {atlasBrand.name} <span>{copy.footerAtlasDescription}</span>
          <PublishedDataVersion />
          <ResearchLink
            control="open-footer-methodology"
            href={routes.methodology}
          >
            {copy.footerMethodologyLink}
          </ResearchLink>
        </Container>
      </footer>
    </PublishedDataScope>
  );
}
