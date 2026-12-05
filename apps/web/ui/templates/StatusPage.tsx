"use client";
import { copy } from "../copy";
import { ResearchPage } from "./ResearchPage";
import { ResearchLink } from "../primitives/ResearchContent";
import { Button } from "../primitives/bootstrap";
import { routes } from "../navigation";
export function StatusPage({
  retry,
  reload = false,
  suppressed = false,
  availableEdition,
}: {
  retry?: () => void;
  reload?: boolean;
  suppressed?: boolean;
  availableEdition?: string;
}) {
  const retryAction =
    retry ?? (reload ? () => window.location.reload() : undefined);
  return (
    <section data-ui="StatusPage">
      <ResearchPage
        section={copy.statusSection}
        title={
          availableEdition ? copy.editionUnavailableHeading : retryAction
            ? copy.databaseUnavailableHeading
            : copy.recordUnavailableHeading
        }
        description={
          availableEdition ? copy.editionUnavailableDescription : retryAction
            ? copy.databaseUnavailableDescription
            : suppressed
              ? copy.recordSuppressionNotice
              : copy.recordUnavailableDescription
        }
      >
        {availableEdition ? <ResearchLink control="open-available-edition" href={availableEdition}>{copy.openAvailableEdition}</ResearchLink> : retryAction ? (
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
