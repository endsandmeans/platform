import { demo } from "../../lib/dataset";
import type { ContestChoice } from "../../lib/contests";
import type { MechanismId } from "../../lib/mechanismMethods";
import type { PublicChainStep } from "../../lib/publicChain";
import type { getPatternLedger } from "../../lib/queries/getPatternLedger";
import { publicChain } from "../../lib/publicChain";
import { metricHref, metricName } from "../../lib/metrics";
import { copy } from "../copy";
import { display } from "../format";
import { routes, researchLink } from "../navigation";
import { BodyText, MetricMethodLink, ResearchLink, ResearchSection, SupportingText } from "../primitives/ResearchContent";
import { MechanismExplainers } from "./MechanismExplainers";
import { MechanismLabels } from "./MechanismLabels";
import { PublicChainSummary } from "./PublicChainSummary";
import { RaceSelector } from "./RacePage";

const words = copy.publicDiscovery;
export function PublicDiscovery({choices,chains,counts}: {
  choices:ContestChoice[]; chains?:PublicChainStep[][]; counts?:{method:MechanismId;count:string}[];
}) {
  const cited = (chains ?? []).filter(path => publicChain(path,false).length);
  return <div data-ui="PublicDiscovery">
    <ResearchSection title={copy.racePage.find}><RaceSelector choices={choices}/></ResearchSection>
    <ResearchSection title={words.chains}>
      <SupportingText>{demo ? words.chainScope : words.editionScope} <MetricMethodLink metric="recent_large_chains"/></SupportingText>
      {cited.map(path => <div key={path[1].id}>
        <PublicChainSummary path={path} incoming={false}/>
        {path.map(step => <BodyText key={step.id}><ResearchLink control="inspect-public-chain-payment" href={routes.evidence(step.id)}>
          {words.records}{copy.separator}{display.number(step.amount!)+" "+step.currency}
        </ResearchLink></BodyText>)}
        <ResearchLink control="open-public-chain-records" href={researchLink(routes.network,{},{
          focus:path[0].subject,category:"funds",depth:"2",
          traceTo:path[1].object,traceMode:"outgoing-transfers",
        }) + "#network-path"}>{copy.exploreNetworkAction}</ResearchLink>
      </div>)}
      {demo && !cited.length && <BodyText>{chains ? words.noChains : copy.calculationUnavailable}</BodyText>}
    </ResearchSection>
    <ResearchSection title={words.patterns}>
      <SupportingText>{demo ? words.countScope : words.editionScope} <MetricMethodLink metric="public_pattern_frequency"/></SupportingText>
      {!counts && <BodyText>{copy.calculationUnavailable}</BodyText>}
      {counts?.map(({method,count}) => <BodyText key={method}>
        <ResearchLink control="open-public-pattern-records" href={metricHref(method)}>
          {metricName(method)}{copy.separator}{copy.qualifyingOrganizations(display.number(count))}{copy.separator}{words.records}
        </ResearchLink>
      </BodyText>)}
    </ResearchSection>
    <MechanismExplainers topic="" version="" metric="" metricVersion=""/>
    <ResearchLink control="open-public-research-records" href={routes.atlas + "?view=research#research-records"}>{words.records}</ResearchLink>
  </div>;
}

export function PatternLedger({ledger, next}: {
  ledger:Awaited<ReturnType<typeof getPatternLedger>>;next:string;
}) {
  return <div data-ui="PatternLedger"><ResearchSection title={words.patternRecords}>
    <MetricMethodLink metric="pattern_organization_order"/>
    {ledger.organizations.map(row => <div key={row.id}>
      <ResearchLink control="open-pattern-organization" href={routes.entity(row.id)}>{row.name ?? words.organization}</ResearchLink>
      <MechanismLabels labels={row.labels}/>
    </div>)}
    {!ledger.organizations.length && <BodyText>{demo ? words.emptyLedger : words.editionScope}</BodyText>}
    {ledger.next && <ResearchLink control="next-pattern-organizations" href={next}>{copy.nextCalculationRecords}</ResearchLink>}
  </ResearchSection></div>;
}
