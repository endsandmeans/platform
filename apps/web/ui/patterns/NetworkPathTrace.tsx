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

export function NetworkPathTrace({
  params,
  focus,
  edges,
  target,
  mode,
  path,
}: {
  params: Params;
  focus: string;
  edges: Edge[];
  target: string;
  mode: TraceMode | null;
  path: Edge[];
}) {
  const entities = new Map<string, string>();
  for (const e of edges) {
    entities.set(e.subject, e.src);
    entities.set(e.object, e.dst);
  }
  entities.delete(focus);
  if (!entities.size && !target) return null;
  return (
    <section data-ui="NetworkPathTrace" id="network-path" tabIndex={-1}>
      <ResearchSection title={copy.networkPathHeading}>
        <MetricMethodLink metric="path_order"/>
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
                {name}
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
        <SupportingText>{copy.networkPathMethod}</SupportingText>
        {demo && <PublicChainSummary path={path} incoming={Boolean(mode?.startsWith("incoming"))} />}
        {target && (
          <>
            {path.length > 0 ? (
              <ListGroup as="ol" numbered>
                {path.map((e) => (
                  <ListGroupItem as="li" key={e.id}>
                    <CitedValue
                      citation={sourceCitation(e)}
                      value={
                        <ResearchLink
                          control="inspect-network-path-step"
                          href={networkInspectionLink(params, "claim." + e.id)}
                        >
                          {copy.networkEdgeLabel(
                            e.src,
                            e.predicate.replaceAll("_", " "),
                            e.dst,
                          )}
                        </ResearchLink>
                      }
                    />
                    <SupportingText><LastDocumented date={e.documentation} citedSourceId={e.source_id} assertionId={e.id} /></SupportingText>
                    {e.currency && (
                      <SupportingText>
                        {copy.calculationAmount(e.amount, e.currency)}
                      </SupportingText>
                    )}
                    {e.challenged && (
                      <SupportingText>{copy.publishedChallenge}</SupportingText>
                    )}
                  </ListGroupItem>
                ))}
              </ListGroup>
            ) : (
              <BodyText>{copy.networkPathUnavailable}</BodyText>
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
      </ResearchSection>
    </section>
  );
}
