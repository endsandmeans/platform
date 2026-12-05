"use client";
import { MechanismLabels } from "./MechanismLabels";
import type { MechanismLabel } from "../../lib/queries/getMechanismLabels";
import { OfficialName, useFiledName } from "../primitives/OfficialName";
import type { AttributeValue } from "../../lib/queries/getOrganizationComparison";
import type { ReceiptStep } from "../../lib/queries/getCommitteeReceiptTrace";
import { attributeKeys, attributePolicy, attributeText, rowsForOrganization, type AttributeKey } from "../../lib/organizationAttributes";
import type { getOrderedOrganizationAttribute } from "../../lib/queries/getOrderedOrganizationAttribute";
import { routes } from "../navigation";
import { copy } from "../copy";
import { display } from "../format";
import { slot } from "../appearance";
import { sourceCitation } from "../citations";
import { PublishedDataVersion } from "../primitives/PublishedDataVersion";
import { SourceMarker } from "../primitives/Citations";
import { ResearchLink, MetricMethodLink, SupportingText } from "../primitives/ResearchContent";
import { Table, ListGroup, ListGroupItem } from "../primitives/bootstrap";

export function OrganizationAttributeValue({field, items, kind}: {field: string; items: AttributeValue[]; kind: string}) {
  const typeRows = attributePolicy.types[kind as keyof typeof attributePolicy.types] ?? attributePolicy.types.organization;
  if (!items.length) return <>{!typeRows.includes(field) ? copy.notApplicableAttribute : copy.notCollectedAttribute}</>;
  return <>{items.map((row,i) => (
    <div key={i} data-ui="OrganizationAttributeValue" {...slot("organizationAttributeValue")}>
      {field==="name" ? <OfficialName entity={row.entity_id} name={row.entity_name}/> : attributeText(row)}
      {row.unit && (row.fact === "top_source_share" || row.fact === "committee_layers") && <> {copy.receiptCurrency(row.unit)}</>}
      {row.evidence.flat().map((source,j) => <SourceMarker key={j} citation={sourceCitation(source)} />)}
      {row.jurisdiction && <ResearchLink control="order-organizations-by-attribute" href={attributeOrderHref(row)}>
        {copy.orderAttribute}
      </ResearchLink>}
      {row.placement !== null && <div {...slot("peerDistribution")}>
        {Number(row.population) < attributePolicy.minimumPopulation ? copy.tooFewPeers(display.number(row.population)) :
        <>
          <meter min={0} max={100} value={Number(row.placement)*100} aria-label={copy.peerPosition} />
          {copy.populationPosition(display.number(row.population),display.number(Math.round(Number(row.placement)*100)),row.jurisdiction,row.org_class)}
          {row.quartiles && <span>{copy.peerQuartiles + copy.separator + row.quartiles.map(v => display.number(v)).join(copy.separator)}</span>}
        </>}
      </div>}
    </div>
  ))}</>;
}

export function OrganizationAttributes({ids, rows,labels=[]}: {ids:string[]; rows:AttributeValue[];labels?:MechanismLabel[]}) {
  const organizations=ids.map(id=>rowsForOrganization(id,rows));
  const first = organizations.find(group=>group.length)?.[0];
  if (!first) return null;
  const scope = first.coverage;
  const period = scope.from || scope.to ? copy.networkPeriodRange(scope.from ?? copy.periodOpen,scope.to ?? copy.periodOpen) : copy.allRecordedDates;
  return (
    <div data-ui="OrganizationAttributes" {...slot("organizationAttributeStrip")}>
      <Table>
        <caption>{copy.organizationAttributeHeading}{copy.separator}{period}{copy.separator}
          {[scope.category,scope.place,scope.role].filter(Boolean).join(copy.separator) || copy.allGeographicRoles}
          <PublishedDataVersion /> <MetricMethodLink metric="organization_attributes" /></caption>
        <thead><tr><th scope="col">{copy.attributeColumn}</th>{organizations.map((group,i)=>
          <th scope="col" key={i}>{group[0] ? <OfficialName entity={group[0].entity_id} name={group[0].entity_name}/> : copy.notApplicableAttribute}</th>)}</tr></thead>
        <tbody>{attributeKeys.map(field=><tr key={field}>
          <th scope="row">{copy.organizationAttributeLabels[field as AttributeKey]}</th>{organizations.map((group,i)=>
            <td key={i}><OrganizationAttributeValue field={field} items={group.filter(row=>row.fact===field)} kind={group[0]?.org_class ?? ""} /></td>)}
        </tr>)}<tr><th scope="row">{copy.mechanismHeading}</th>{ids.map(id=>
          <td key={id}><MechanismLabels labels={labels.filter(row=>row.entity_id===id)}/></td>)}</tr></tbody>
      </Table>
    </div>
  );
}

export function CommitteeTimeline({rows, id}: {rows:AttributeValue[]; id:string}) {
  const facts=rowsForOrganization(id,rows);
  if (facts[0]?.org_class!=="committee") return null;
  const dated=facts.filter(row=>row.value && attributePolicy.timeline.includes(row.fact))
    /* metric:organization_attributes */.sort((a,b)=>a.value!.localeCompare(b.value!) || a.fact.localeCompare(b.fact));
  return <section data-ui="CommitteeTimeline"><h3>{copy.committeeTimeline}</h3><SupportingText>{copy.eventTimingLimitation}</SupportingText>
    <ListGroup as="ul">{dated.map(row=><ListGroupItem as="li" key={row.fact+row.value}>
      {row.value}{copy.separator}{copy.organizationAttributeLabels[row.fact as AttributeKey]}
      {row.evidence.map((s,i)=><SourceMarker key={i} citation={sourceCitation(s)} />)}
    </ListGroupItem>)}</ListGroup></section>;
}

export function CommitteeReceiptTrace({steps}: {steps:ReceiptStep[]}) {
  const filedName=useFiledName();
  if (!steps.length) return null;
  return <section data-ui="CommitteeReceiptTrace"><h3>{copy.receiptTraceHeading}</h3>
    <SupportingText>{copy.receiptTraceBoundary}</SupportingText><MetricMethodLink metric="committee_receipt_trace" />
    <ListGroup as="ol">{steps.map(step=><ListGroupItem as="li" key={step.visited.join(".")+step.currency}>
      {copy.receiptStep(filedName(step.payee,step.recipient_name),step.share===null ? null : display.number(step.share)+"%",
        step.currency,step.payer_name ? filedName(step.payer,step.payer_name) : copy.undisclosedSourceName)}
      {step.terminal==="cycle" && copy.receiptCycle}{step.terminal==="limit" && copy.receiptLimit}
      {step.evidence.map((s,i)=><SourceMarker key={i} citation={sourceCitation(s)} />)}
    </ListGroupItem>)}</ListGroup></section>;
}

function attributeOrderHref(row:AttributeValue, page=1) {
  const query = new URLSearchParams({attribute:row.fact,org_class:row.org_class,jurisdiction:row.jurisdiction,unit:row.unit});
  for (const [k,v] of Object.entries(row.coverage)) if (v) query.set(k,v);
  if (page>1) query.set("page",String(page));
  return routes.search+"?"+query;
}

export function OrderedOrganizationAttribute({result}: {result:NonNullable<Awaited<ReturnType<typeof getOrderedOrganizationAttribute>>>}) {
  return <section data-ui="OrderedOrganizationAttribute">
    <h2>{copy.organizationAttributeLabels[result.fact as AttributeKey]}</h2>
    <SupportingText>{[copy.ascendingAttributeOrder,result.kind,result.jurisdiction].join(copy.separator)}</SupportingText>
    <MetricMethodLink metric="organization_attributes" />
    {!result.records.length && <SupportingText>{copy.noSearchResults}</SupportingText>}
    <ListGroup as="ol">{result.records.map((row,i)=><ListGroupItem as="li" key={i}>
      <ResearchLink control="open-comparable-organization" href={routes.entity(row.entity_id)}>{row.entity_name}</ResearchLink>
      {copy.separator}{attributeText(row)}{row.evidence.flat().map((source,j)=><SourceMarker key={j} citation={sourceCitation(source)}/>)}
    </ListGroupItem>)}</ListGroup>
    {result.more && <ResearchLink control="next-organization-attribute-page" href={attributeOrderHref(result.records[0],result.page+1)}>{copy.searchNextPageAction}</ResearchLink>}
  </section>;
}
