import { FocusComparison } from "./FocusComparison";
import { StatedPurpose } from "./StatedObjectives";
import type { StatedObjective } from "../../lib/queries/getStatedObjectives";
import { LastDocumented } from "./LastDocumented";
import { date, param, type Params } from "../../lib/research";
import { display } from "../format";
import { copy } from "../copy";
import { slot, componentOptions } from "../appearance";
import type { Edge } from "../../lib/research";
import { routes } from "../navigation";
import { SourceMarker } from "../primitives/Citations";
import { sourceCitation, sharedSourceCitation } from "../citations";
import { Table } from "../primitives/bootstrap";
import { EmptyState, ResearchLink, MetricMethodLink } from "../primitives/ResearchContent";
export function RelationshipTable({ edges, params = {}, objectives = [] }: { objectives?: StatedObjective[]; edges: Edge[]; params?: Params }) {
  const start = date(param(params, "from")), end = date(param(params, "to"));
  const period = start || end ? copy.networkPeriodRange(display.period(start) ?? copy.periodOpen, display.period(end) ?? copy.periodOpen) : copy.allRecordedDates;
  if (!edges.length)
    return <EmptyState>{copy.emptyRelationshipTable}</EmptyState>;
  const shared = sharedSourceCitation(edges.map(sourceCitation));
  return (
    <Table data-ui="RelationshipTable" {...componentOptions.relationshipTable}>
      <caption>
        {copy.relationshipTableCaption} {copy.relationshipFilterPeriod(period)}{" "}
        {edges[0].documentation && copy.documentationReference(edges[0].documentation.as_of, edges[0].documentation.threshold_days)}{" "}
        <MetricMethodLink metric="record_order" />
        {shared && <SourceMarker citation={shared} />}
      </caption>
      <thead>
        <tr>
          {[
            copy.relationshipFromColumn,
            copy.relationshipTypeColumn,
            copy.relationshipToColumn,
            copy.relationshipEvidenceColumn,
            copy.lastDocumented,
          ].map((h) => (
            <th key={h} scope="col">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {edges.map((e) => (
          <tr key={e.id}>
            <td>
              <ResearchLink
                control="open-relationship-subject"
                href={routes.entity(e.subject)}
              >
                {e.diagram?.undisclosed_payer ? copy.undisclosedPayerNode : e.src}
              </ResearchLink>
              {e.src_source_id && (
                <SourceMarker
                  citation={sourceCitation({
                    source_id: e.src_source_id,
                      classification: e.src_classification,
                    attribute_id: e.src_attribute_id,
                  })}
                />
              )}
              <StatedPurpose records={objectives} entity={e.subject} />
            </td>
            <td>
              {e.predicate.replaceAll("_", " ")}
              <FocusComparison result={e.focusComparison} params={params} />
              {e.diagram && <small {...slot("relationshipAmount")}>{[e.diagram.category_label ?? e.diagram.category,e.diagram.quoted_purpose,e.diagram.indicator].filter(Boolean).join(copy.separator)}</small>}
              {e.currency && (
                <small {...slot("relationshipAmount")}>
                  {display.currency(e.amount, e.currency, copy.amountUndisclosed)}
                </small>
              )}
            </td>
            <td>
              <ResearchLink
                control="open-relationship-object"
                href={routes.entity(e.object)}
              >
                {e.dst}
              </ResearchLink>
              {e.dst_source_id && (
                <SourceMarker
                  citation={sourceCitation({
                    source_id: e.dst_source_id,
                      classification: e.dst_classification,
                    attribute_id: e.dst_attribute_id,
                  })}
                />
              )}
              <StatedPurpose records={objectives} entity={e.object} />
            </td>
            <td>
              <ResearchLink
                control="inspect-relationship-evidence"
                href={routes.evidence(e.id)}
              >
                {e.classification}
                {e.challenged ? copy.relationshipChallengeSuffix : ""}
              </ResearchLink>
              {!shared && <SourceMarker citation={sourceCitation(e)} />}
            </td>
            <td><LastDocumented date={e.documentation} citedSourceId={e.source_id} assertionId={e.id} /></td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
