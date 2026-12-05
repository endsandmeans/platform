import type { ReactNode } from "react";
import type { SourcePointer } from "../../lib/queries/types";
import { sourceCitation } from "../citations";
import { CitedValue } from "../primitives/Citations";
import {
  PublishedDataScope,
  PublishedDataVersion,
} from "../primitives/PublishedDataVersion";
import { BodyText, ResearchLink, MetricMethodLink } from "../primitives/ResearchContent";
import { Container } from "../primitives/bootstrap";
import { atlasBrand } from "../brand";
import { copy } from "../copy";
import { routes } from "../navigation";
import { AtlasNavigation } from "./AtlasShell";
import { slot } from "../appearance";

export function PublishedDataFrame({
  version, coverage,
  day,
  share,
  credits,
  unreconciled = false,
  children,
}: {
  version: string | null; coverage?:string|null;
  day?: string;
  share?: string;
  unreconciled?: boolean;
  credits: (SourcePointer & { attribution: string })[];
  children?: ReactNode;
}) {
  return (
    <PublishedDataScope edition={version && day ? {version, day} : null}>
      <AtlasNavigation />
      <Container
        as="main"
        id="main"
        data-ui="PublishedDataFrame"
        {...slot("mainContent")}
      >
        {unreconciled && (
          <BodyText>
            {copy.unreconciledReaderNotice}{" "}
            <ResearchLink control="review-import-checks" href={routes.methodology + "#publisher-checks"}>
              {copy.reviewImportChecks}
            </ResearchLink>
          </BodyText>
        )}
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
          <BodyText>{copy.filingCoverage} {coverage ?? copy.valueUnknown}{copy.separator}{copy.coverageScope}</BodyText>
          <PublishedDataVersion />
          {share && <ResearchLink control="share-research-view" href={share}>{copy.shareResearchView}</ResearchLink>}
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
