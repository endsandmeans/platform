import type { DisclosureFact } from "../../lib/queries/getOrganizationDisclosure";
import type { DisclosureLink } from "../../lib/queries/getDisclosureLinks";
import { copy } from "../copy";
import { display } from "../format";
import { slot } from "../appearance";
import { routes } from "../navigation";
import { sourceCitation } from "../citations";
import { SourceMarker } from "../primitives/Citations";
import { MetricMethodLink, ResearchLink, SupportingText } from "../primitives/ResearchContent";
import { Button, Form, FormControl, FormLabel, Table } from "../primitives/bootstrap";

function label(key:string) {
  return copy.organizationAttributeLabels[key as keyof typeof copy.organizationAttributeLabels] ?? key.replaceAll("_"," ");
}
export function DisclosureHistory({id,day,version,facts,links}: {
  id:string;day:string;version:string;facts:DisclosureFact[];links:DisclosureLink[];
}) {
  const fields=new Map<string,{fact:string;unit:string}>();
  for (const row of facts) fields.set(row.fact+"/"+row.unit,row);
  for (const fact of ["spending","receipts","report_due"]) {
    if (!facts.some(row=>row.fact===fact)) fields.set(fact,{fact,unit:""});
  }
  return <section data-ui="DisclosureHistory" {...slot("organizationAttributeStrip")}>
    <h2>{copy.disclosureHistory}</h2>
    <Form action={routes.entity(id)} method="get" {...slot("filterForm")}>
      <FormLabel htmlFor="disclosure-comparison-day">{copy.disclosureComparisonDay}</FormLabel>
      <FormControl type="hidden" name="data_version" value={version}/>
      <FormControl data-control="choose-disclosure-day" id="disclosure-comparison-day" type="date" name="as_of" defaultValue={day}/>
      <Button type="submit" data-control="compare-disclosure-day">{copy.disclosureCompare}</Button>
    </Form>
    <SupportingText>{copy.disclosureLimit}</SupportingText>
    <SupportingText>{copy.eventTimingLimitation}</SupportingText>
    <MetricMethodLink metric="disclosure_timing"/>
    <Table><caption>{copy.disclosureHistory}</caption><thead><tr>
      <th scope="col">{copy.attributeColumn}</th><th scope="col">{copy.disclosureChosen} {day}</th>
      <th scope="col">{copy.disclosureCurrent}</th></tr></thead>
      <tbody>{Array.from(fields,([key,{fact,unit}])=><tr key={key}><th scope="row">{label(fact)} {unit}</th>
        {(["chosen","current"] as const).map(snapshot=>{
          const values=facts.filter(row=>row.snapshot===snapshot && row.fact===fact && row.unit===unit);
          return <td key={snapshot}>{values.length ? values.map((r,i)=><div key={i}>
            {r.unit ? display.currency(r.value,r.unit,copy.noKnownAmount) : r.value}
            {r.evidence.map((e,j)=><div key={j}>
              <SourceMarker citation={sourceCitation(e)}/>{e.locator}{copy.separator}
              {copy.publisherFilingClock} {e.filing_time ?? copy.valueUnknown}{copy.separator}
              {copy.siteReleaseClock} {e.site_time ? display.timestamp(e.site_time) : copy.valueUnknown}
            </div>)}
          </div>) : copy.noTimedFact}</td>;
        })}
      </tr>)}</tbody></Table>
    {links.map(link=><p key={link.earlier_assertion+link.later_assertion}>
      {copy.laterDisclosure} {display.timestamp(link.publisher_filed_at)}{copy.separator}
      <ResearchLink control="open-earlier-disclosure-record" href={routes.evidence(link.earlier_assertion)}>{copy.earlierDisclosedSpending}</ResearchLink>
      {copy.separator}<ResearchLink control="open-later-disclosure-record" href={routes.evidence(link.later_assertion)}>{copy.laterDisclosedFunding}</ResearchLink>
      <SourceMarker citation={sourceCitation(link)}/>{link.locator}
    </p>)}
  </section>;
}

export function SourceFactClocks({facts}:{facts:import("../../lib/queries/getSourceFactClocks").SourceFactClock[]}) {
  return <details data-ui="SourceFactClocks"><summary>{copy.factReleaseClocks}</summary>
    <Table><caption>{copy.factReleaseClocks}</caption><thead><tr><th scope="col">{copy.filingLocator}</th>
      <th scope="col">{copy.publisherFilingClock}</th><th scope="col">{copy.siteReleaseClock}</th></tr></thead>
      <tbody>{facts.map(f=><tr key={f.fact_key}><th scope="row">{f.locator}</th>
        <td>{f.publisher_filed_at ? display.timestamp(f.publisher_filed_at) : f.filing_period ?? copy.valueUnknown}</td>
        <td>{f.first_published_at ? display.timestamp(f.first_published_at) : copy.valueUnknown}</td></tr>)}</tbody>
    </Table></details>;
}
