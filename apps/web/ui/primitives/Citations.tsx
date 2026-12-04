import { PublishedDataVersion } from "./PublishedDataVersion";
import type { ReactNode } from "react";
import type { Citation } from "../citations";
import { ResearchLink } from "./ResearchContent";
import { copy } from "../copy";
import { slot } from "../appearance";
import { routes } from "../navigation";
export function SourceMarker({ citation }: { citation: Citation | null }) {
  return (
    <small data-ui="SourceMarker" {...slot("citationMarker")}>
      {" "}
      {citation ? (
        citation.kind === "source" ? (
          <ResearchLink control="inspect-value-source" href={citation.href}>
            {copy.sourceMarkerLabel}
          </ResearchLink>
        ) : (
          <>
            <ResearchLink
              control="inspect-calculation-records"
              href={citation.href}
            >
              {copy.calculationRecordsLabel}
            </ResearchLink>
            {copy.separator}
            <ResearchLink
              control="inspect-calculation-method"
              href={
                (citation.href.startsWith("#")
                  ? routes.methodology
                  : citation.href.split("#")[0]) + "#calculation-method"
              }
            >
              {copy.calculationMethodVersion(citation.version)}
            </ResearchLink>
            {citation.partial
              ? copy.calculationPartial
              : copy.calculationComplete}
          </>
        )
      ) : (
        copy.valueUnverified
      )}
      {citation && <PublishedDataVersion />}
    </small>
  );
}
export function CitedValue({
  value,
  citation,
  markerOnly = false,
}: {
  value: ReactNode;
  citation: Citation | null;
  markerOnly?: boolean;
}) {
  return (
    <span data-ui="CitedValue">
      {!markerOnly && (value ?? copy.valueUnknown)}{" "}
      {citation?.kind === "source" && <small>{citation.classification}</small>}
      <SourceMarker citation={citation} />
    </span>
  );
}
