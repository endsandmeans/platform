import { slot, componentOptions } from "../appearance";
import type { Edge } from "../../lib/research";
import { routes } from "../navigation";
import { Table } from "../primitives/bootstrap";
import { EmptyState, ResearchLink } from "../primitives/ResearchContent";
export function RelationshipTable({ edges }: { edges: Edge[] }) {
  if (!edges.length)
    return <EmptyState>No published relationships match this view.</EmptyState>;
  return (
    <Table data-ui="RelationshipTable" {...componentOptions.relationshipTable}>
      <caption {...slot("accessibleTableCaption")}>
        Relationships and supporting evidence
      </caption>
      <thead>
        <tr>
          {["From", "Relationship", "To", "Evidence"].map((h) => (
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
                {e.src}
              </ResearchLink>
            </td>
            <td>
              {e.predicate.replaceAll("_", " ")}
              {e.currency && (
                <small {...slot("relationshipAmount")}>
                  {e.amount ?? "Undisclosed"} {e.currency}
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
            </td>
            <td>
              <ResearchLink
                control="inspect-relationship-evidence"
                href={routes.evidence(e.id)}
              >
                {e.classification}
                {e.challenged ? " · challenged" : ""}
              </ResearchLink>
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
