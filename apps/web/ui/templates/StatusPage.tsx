"use client";
import { copy } from "../copy";
import { ResearchPage } from "./ResearchPage";
import { ResearchLink } from "../primitives/ResearchContent";
import { Button } from "../primitives/bootstrap";
import { routes } from "../navigation";
export function StatusPage({ retry }: { retry?: () => void }) {
  return (
    <section data-ui="StatusPage">
      <ResearchPage
        section={copy.statusSection}
        title={
          retry
            ? copy.databaseUnavailableHeading
            : copy.recordUnavailableHeading
        }
        description={
          retry
            ? copy.databaseUnavailableDescription
            : copy.recordUnavailableDescription
        }
      >
        {retry ? (
          <Button
            data-control="retry-research-request"
            type="button"
            onClick={retry}
          >
            {copy.retryLabel}
          </Button>
        ) : (
          <ResearchLink control="return-to-atlas" href={routes.atlas}>
            {copy.returnToAtlasLabel}
          </ResearchLink>
        )}
      </ResearchPage>
    </section>
  );
}
