"use client";
import { ResearchPage } from "./ResearchPage";
import { ResearchLink } from "../primitives/ResearchContent";
import { Button } from "../primitives/bootstrap";
import { routes } from "../navigation";
export function StatusPage({ retry }: { retry?: () => void }) {
  return (
    <section data-ui="StatusPage">
      <ResearchPage
        section="Research atlas"
        title={retry ? "Research data unavailable" : "Record unavailable"}
        description={
          retry
            ? "The database could not serve this request."
            : "This record is outside the current published dataset."
        }
      >
        {retry ? (
          <Button
            data-control="retry-research-request"
            type="button"
            onClick={retry}
          >
            Retry
          </Button>
        ) : (
          <ResearchLink control="return-to-atlas" href={routes.atlas}>
            Return to the atlas
          </ResearchLink>
        )}
      </ResearchPage>
    </section>
  );
}
