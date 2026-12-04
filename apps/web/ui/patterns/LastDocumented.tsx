import type { Documentation } from "../../lib/queries/types";
import { copy } from "../copy";
import { sourceCitation } from "../citations";
import { SourceMarker } from "../primitives/Citations";

export function LastDocumented({
  date,
  assertionId,
  citedSourceId,
}: {
  date: Documentation | null;
  assertionId?: string | null;
  citedSourceId?: string | null;
}) {
  return (
    <span data-ui="LastDocumented">
      {copy.documentationLabel(date)}
      {date?.sources
        .filter((s) => s.source_id !== citedSourceId)
        .map((source) => (
          <SourceMarker
            key={source.source_id}
            citation={sourceCitation({
              source_id: source.source_id,
              assertion_id: assertionId,
            })}
          />
        ))}
    </span>
  );
}
