import type { ContestChoice, ContestFiling, ContestData } from "../../lib/contests";
import { copy } from "../copy";
import { display } from "../format";
import { routes } from "../navigation";
import { displayedRecordsCitation, sourceCitation } from "../citations";
import { slot } from "../appearance";
import { Button, Form, FormLabel, FormSelect } from "../primitives/bootstrap";
import { EditionFormFields } from "../primitives/PublishedDataVersion";
import { BodyText, MetricMethodLink, RecordFields, ResearchLink, ResearchSection, SupportingText } from "../primitives/ResearchContent";
import { CitedValue } from "../primitives/Citations";
import { ExplainerLink } from "./MechanismExplainers";
import { MechanismLabels } from "./MechanismLabels";
import { CommitteeReceiptTrace } from "./OrganizationAttributes";

const words = copy.racePage;
const anchor = "contest-filing";
const ledger = "contest-spending-filings";
const ref = (source_id:string) => sourceCitation({source_id,source_anchor:anchor});
const raceHref = (id:string, after?:string) => routes.races+"?"+new URLSearchParams(after ? {contest:id,after} : {contest:id});
const contestName = (c:Pick<ContestChoice,"state"|"office"|"cycle"|"district">) =>
  [c.state,c.office,c.district && words.district+" "+c.district,c.cycle].filter(Boolean).join(copy.separator);

export function RaceSelector({choices,state="",district=""}: {choices:ContestChoice[];state?:string;district?:string}) {
  const matches=choices.filter(c=>(!state || c.state===state) && (!district || c.district===district));
  return <section data-ui="RaceSelector" {...slot("researchSection")}>
    <Form method="get" action={routes.races} {...slot("filterForm")}>
      <EditionFormFields />
      <FormLabel htmlFor="contest-state">{words.state}</FormLabel>
      <FormSelect id="contest-state" name="state" defaultValue={state} data-control="find-state-contests">
        <option value="">{words.any}</option>
        {[...new Set(choices.map(c=>c.state))].map(s=>s && <option key={s}>{s}</option>)}
      </FormSelect>
      <FormLabel htmlFor="contest-district">{words.district}</FormLabel>
      <FormSelect id="contest-district" name="district" defaultValue={district} data-control="find-district-contests">
        <option value="">{words.any}</option>
        {[...new Set(choices.map(c=>c.district))].map(d=>d && <option key={d}>{d}</option>)}
      </FormSelect>
      <Button type="submit" data-control="submit-contest-selection">{words.find}</Button>
    </Form>
    {matches.map(c=><BodyText key={c.contest_id}><ResearchLink control="open-contest" href={raceHref(c.contest_id)}>
      {contestName(c)}</ResearchLink><CitedValue value={null} markerOnly citation={ref(c.source_id)}/></BodyText>)}
    {!matches.length && <BodyText>{words.unavailable}</BodyText>}
  </section>;
}

export function ContestFilingFields({filings}: {filings:ContestFiling[]}) {
  const [row]=filings;
  if (!row) return null;
  const fields = [
    [words.office,row.office],[words.state,row.state],[words.district,row.district],[words.cycle,row.cycle],
    [words.code,row.candidate_id],[words.candidate,row.candidate_name],[words.party,row.party],[words.spender,row.spender],[words.line,row.line_id],
    [words.split,row.indicator && words[row.indicator]],[words.amount,row.amount],[words.currency,row.currency],
    [words.event,row.event],[words.event_day,row.event_day],
  ] as const;
  return <div data-ui="ContestFilingFields"><ResearchSection id={anchor} title={words.source}>
    <RecordFields entries={fields.filter(pair=>pair[1]!==null)} citation={ref(row.source_id)}/>
  </ResearchSection></div>;
}

export function RacePage({data,after}: {data:ContestData;after:boolean}) {
  const {roster,totals,filings,lines,steps,labels}=data;
  const first=roster[0];
  const names=new Map(roster.map(row=>[row.candidate_id,row.candidate_name]));
  const results=filings.filter(f=>f.record_type==="contest_result" && f.event && f.event_day && names.has(f.candidate_id));
  function amount(total:typeof totals[number]) {
    return <CitedValue value={display.currency(total.known_amount,total.currency,copy.amountUndisclosed)}
      citation={displayedRecordsCitation("contest_spending",ledger,!total.complete || total.control_matches===false)}/>;
  }
  return <div data-ui="RacePage">
    <ResearchSection title={contestName(first)}>
      <CitedValue value={words.register} citation={ref(first.source_id)}/>
      <SupportingText>{words.candidates}</SupportingText>
      {roster.map(c=><BodyText key={c.source_id}><CitedValue value={[c.candidate_name,c.candidate_id,c.party].filter(Boolean).join(copy.separator)}
        citation={ref(c.source_id)}/></BodyText>)}
      <ExplainerLink topic="independent_expenditures"/>
    </ResearchSection>
    <ResearchSection title={words.total}>
      <MetricMethodLink metric="contest_spending" />
      {totals.filter(t=>t.dimension==="contest").map(t=><BodyText key={t.currency}>{amount(t)}{copy.separator}
        {t.control_matches===null ? words.unchecked : t.control_matches ? words.matched : words.mismatch}</BodyText>)}
      {filings.filter(f=>f.record_type==="contest_control").map(f=><BodyText key={f.source_id}>{words.control}{copy.separator}
        <CitedValue value={display.currency(f.amount,f.currency ?? "",copy.amountUndisclosed)} citation={ref(f.source_id)}/></BodyText>)}
      {!totals.length && <BodyText>{words.empty}</BodyText>}
      <ResearchLink control="show-contest-records" href={"#"+ledger}>{words.inspect}</ResearchLink>
    </ResearchSection>
    <ResearchSection title={words.byCandidate}>
      {totals.filter(t=>t.dimension==="candidate").map(t=><BodyText key={[t.candidate_id,t.indicator,t.currency].join("/")}>
        {names.get(t.candidate_id)}{copy.separator}{t.indicator ? words[t.indicator] : words.unknown}{copy.separator}{amount(t)}</BodyText>)}
    </ResearchSection>
    <ResearchSection title={words.spenders}>
      {totals.filter(t=>t.dimension==="spender" && t.spender).map(t=>{
        const id=t.spender!;
        const incoming=steps?.filter(step=>step.root===id) ?? [];
        return <div key={id}>
          <BodyText><CitedValue value={t.spender_name} citation={sourceCitation({source_id:t.name_source_id,attribute_id:t.name_attribute_id})} />
            {copy.separator}{amount(t)}</BodyText>
          {steps === null ? <SupportingText>{copy.receiptTraceHeading}{copy.separator}{copy.calculationUnavailable}</SupportingText>
            : incoming.length ? <CommitteeReceiptTrace steps={incoming}/> : <SupportingText>{words.traceMissing}</SupportingText>}
          {labels === null ? <SupportingText>{copy.mechanismHeading}{copy.separator}{copy.calculationUnavailable}</SupportingText>
            : <MechanismLabels labels={labels.filter(label=>label.entity_id===id)}/>}
          <ResearchLink control="open-contest-funding-tree" href={routes.fundingTree(id)}>{words.tree}</ResearchLink>
        </div>;
      })}
    </ResearchSection>
    <ResearchSection id={ledger} title={words.filings}>
      {lines.map(line=><BodyText key={line.source_id}><CitedValue value={[line.line_id,line.spender_name,names.get(line.candidate_id),
        line.indicator ? words[line.indicator] : words.unknown,display.currency(line.amount,line.currency ?? "",copy.amountUndisclosed)].join(copy.separator)}
        citation={ref(line.source_id)}/></BodyText>)}
      {after && <ResearchLink control="first-contest-filing-page" href={raceHref(first.contest_id)+"#"+ledger}>{words.first}</ResearchLink>}
      {data.next && <ResearchLink control="next-contest-filing-page" href={raceHref(first.contest_id,data.next)+"#"+ledger}>{words.next}</ResearchLink>}
    </ResearchSection>
    <ResearchSection title={words.result}>
      {results.map(row=><BodyText key={row.source_id}><CitedValue value={[display.period(row.event_day),row.event,names.get(row.candidate_id)].join(copy.separator)} citation={ref(row.source_id)}/></BodyText>)}
      <SupportingText>{results.length ? copy.eventTimingLimitation : words.noResult}</SupportingText>
    </ResearchSection>
    <ResearchLink control="return-to-race-selector" href={routes.races}>{words.back}</ResearchLink>
  </div>;
}
