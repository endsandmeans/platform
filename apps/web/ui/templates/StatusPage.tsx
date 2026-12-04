"use client";
import { copy } from "../copy";
import { ResearchPage } from "./ResearchPage";
import { ResearchLink } from "../primitives/ResearchContent";
import { Button } from "../primitives/bootstrap";
import { routes } from "../navigation";
export function StatusPage({
  retry,
  reload = false,
}: {
  retry?: () => void;
  reload?: boolean;
}) {
  const retryAction =
    retry ?? (reload ? () => window.location.reload() : undefined);
  return (
    <section data-ui="StatusPage">
      <ResearchPage
        section={copy.statusSection}
        title={
          retryAction
            ? copy.databaseUnavailableHeading
            : copy.recordUnavailableHeading
        }
        description={
          retryAction
            ? copy.databaseUnavailableDescription
            : copy.recordUnavailableDescription
        }
      >
        {retryAction ? (
          <Button
            data-control="retry-research-request"
            type="button"
            onClick={retryAction}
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
