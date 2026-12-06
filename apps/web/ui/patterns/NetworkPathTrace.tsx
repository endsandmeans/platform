import { OfficialName } from "../primitives/OfficialName";
import { StatedPurpose } from "./StatedObjectives";
import type { StatedObjective } from "../../lib/queries/getStatedObjectives";
import { FocusComparison } from "./FocusComparison";
import { PublicChainSummary } from "./PublicChainSummary";
import { demo } from "../../lib/dataset";
import { LastDocumented } from "./LastDocumented";
import { type Edge } from "../../lib/research";
import { traceModes, type TraceMode } from "../../lib/networkPath";
import { copy } from "../copy";
import {
  type Params,
  queryFields,
  routes,
  networkInspectionLink,
  researchLink,
} from "../navigation";
import { slot } from "../appearance";
import { sourceCitation } from "../citations";
import { PreservedFields } from "./ResearchForms";
import {
  Form,
  FormSelect,
  FormLabel,
  Button,
  ListGroup,
  ListGroupItem,
} from "../primitives/bootstrap";
import {
  MetricMethodLink,
  ResearchSection,
  ResearchLink,
  SupportingText,
  BodyText,
} from "../primitives/ResearchContent";
import { CitedValue } from "../primitives/Citations";

// A traced path reads in the direction of each recorded relationship, from payer to recipient.
export function NetworkPathTrace({
  params,
  focus,
  edges,
  target,
  mode,
  path,
  objectives,
  featured = false,
}: {
  params: Params;
  focus: string;
  edges: Edge[];
  target: string;
  mode: TraceMode | null;
  path: Edge[];
  objectives: StatedObjective[];
  featured?: boolean;
}) {
  const entities = new Map<string, string>();
  for (const e of edges) {
    entities.set(e.subject, e.src);
    entities.set(e.object, e.dst);
  }
  entities.delete(focus);
  if (!entities.size && !target) return null;
  const ordered = mode?.startsWith("incoming") ? [...path].reverse() : path;
  const chained = ordered.every(
    (e, i) => i === 0 || ordered[i - 1].object === e.subject,
  );
  const form = (
    <Form
      method="get"
      action={routes.network + "#network-path"}
      {...slot("networkInspectForm")}
    >
      <PreservedFields
        params={params}
        names={queryFields.filter(
          (key) => key !== "traceTo" && key !== "traceMode",
        )}
      />
      <FormLabel htmlFor="network-path-target">
        {copy.networkPathTarget}
      </FormLabel>
      <FormSelect
        name="traceTo"
        id="network-path-target"
        required
        defaultValue={target}
        key={target}
        data-control="choose-network-path-target"
      >
        <option value="">{copy.chooseNetworkRecord}</option>
        {[...entities].map(([id, name]) => (
          <option value={id} key={id}>
            <OfficialName entity={id} name={name} plain/>
          </option>
        ))}
      </FormSelect>
      <FormLabel htmlFor="network-path-direction">
        {copy.networkPathDirection}
      </FormLabel>
      <FormSelect
        name="traceMode"
        id="network-path-direction"
        defaultValue={mode ?? traceModes[0]}
        key={mode}
        data-control="choose-network-path-direction"
      >
        {traceModes.map((m) => (
          <option value={m} key={m}>
            {copy.networkPathModes[m]}
          </option>
        ))}
      </FormSelect>
      <Button type="submit" data-control="trace-network-path">
        {copy.traceNetworkPath}
      </Button>
    </Form>
  );
  return (
    <section
      data-ui="NetworkPathTrace"
      id="network-path"
      tabIndex={-1}
      {...slot(featured ? "networkPathFeatured" : "networkPathPanel")}
    >
      <ResearchSection title={copy.networkPathHeading}>
        {target && (
          <>
            {path.length > 0 ? (
              <ListGroup as="ol" {...slot("pathFlow")}>
                {ordered.map((e, i) => (
                  <ListGroupItem as="li" key={e.id} {...slot("pathStep")}>
                    {(i === 0 || !chained) && (
                      <span {...slot("pathNode")}><OfficialName entity={e.subject} name={e.src}/><StatedPurpose records={objectives} entity={e.subject} /></span>
                    )}
                    <span {...slot("pathEdge")}>
                      <ResearchLink
                        control="inspect-network-path-step"
                        href={networkInspectionLink(params, "claim." + e.id)}
                        accessibleName={(e.currency ? copy.calculationAmount(e.amount, e.currency) + copy.separator : "") + copy.networkEdgeLabel(
                          e.src,
                          e.predicate.replaceAll("_", " "),
                          e.dst,
                        )}
                      >
                        {e.currency
                          ? copy.calculationAmount(e.amount, e.currency)
                          : e.predicate.replaceAll("_", " ")}
                      </ResearchLink>
                      <span {...slot("pathEdgeMeta")}>
                        <LastDocumented
                          date={e.documentation}
                          citedSourceId={e.source_id}
                          assertionId={e.id}
                        />
                        <CitedValue
                          value={null}
                          citation={sourceCitation(e)}
                          markerOnly
                        />
                      </span>
                      <FocusComparison result={e.focusComparison} params={params} />
                      {e.challenged && (
                        <span {...slot("pathEdgeMeta")}>
                          {copy.publishedChallenge}
                        </span>
                      )}
                    </span>
                    <span {...slot("pathNode")}><OfficialName entity={e.object} name={e.dst}/><StatedPurpose records={objectives} entity={e.object} /></span>
                  </ListGroupItem>
                ))}
              </ListGroup>
            ) : (
              <BodyText>{copy.networkPathUnavailable}</BodyText>
            )}
            {demo && (
              <PublicChainSummary
                path={path}
                incoming={Boolean(mode?.startsWith("incoming"))}
              />
            )}
            <BodyText>
              <ResearchLink
                control="clear-network-path"
                href={
                  researchLink(routes.network, params, {
                    traceTo: "",
                    traceMode: "",
                  }) + "#network-path"
                }
              >
                {copy.clearNetworkPath}
              </ResearchLink>
            </BodyText>
          </>
        )}
        <div {...slot("pathControls")}>
          <MetricMethodLink metric="path_order" />
          {form}
          <SupportingText>{copy.networkPathMethod}</SupportingText>
        </div>
      </ResearchSection>
    </section>
  );
}
