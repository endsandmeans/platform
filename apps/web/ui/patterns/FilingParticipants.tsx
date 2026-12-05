"use client";
import { useFiledName } from "../primitives/OfficialName";
import type {ParticipantDetails,ParticipantEvidence} from "../../lib/queries/getParticipantDetails";
import type {ParticipantLocator} from "../../lib/queries/getParticipantLocators";
import {copy} from "../copy";
import {display} from "../format";
import {slot} from "../appearance";
import {routes} from "../navigation";
import {sourceCitation} from "../citations";
import {SourceMarker} from "../primitives/Citations";
import {SupportingText,MetricMethodLink,ResearchLink} from "../primitives/ResearchContent";
import {ListGroup,ListGroupItem,Table} from "../primitives/bootstrap";

function lineCitation(e:ParticipantEvidence) {
  return sourceCitation({source_id:e.source_id,source_anchor:"participant-line-"+e.line});
}

export function FilingParticipants({ids,names,details}: {ids:string[];names:Record<string,string>;details:ParticipantDetails}) {
  const filedName=useFiledName();
  if (!ids.length) return null;
  return <section data-ui="FilingParticipants" {...slot("organizationAttributeStrip")}>
    <h3>{copy.participantHeading}</h3><MetricMethodLink metric="filing_participants"/>
    <SupportingText>{copy.infrastructureScope}</SupportingText>
    <ListGroup as="ul">{details.items.map((item,i)=>{
      const committees=new Map(item.evidence.map(e=>[e.committee,e.name]));
      return <ListGroupItem as="li" key={i}>
        {copy.participantRoles[item.role as keyof typeof copy.participantRoles]}{item.participant && item.participant_name && <> {copy.separator}
          <ResearchLink control="open-infrastructure-organization" href={routes.entity(item.participant)}>{item.participant_name}</ResearchLink></>}
        {ids.filter(id=>committees.has(id)).map(id=><div key={id}>{filedName(id,names[id])}{copy.separator}
          {copy.participantShared(display.number(Number(item.committee_count)-1),display.number(item.overall_count))}
          {Array.from(committees).filter(([other])=>other!==id).map(([other,name])=><span key={other}>{copy.separator}
            <ResearchLink control="open-sharing-committee" href={routes.entity(other)}>{name}</ResearchLink></span>)}</div>)}
        {item.evidence.map((e,j)=><SourceMarker key={j} citation={lineCitation(e)}/>)}
      </ListGroupItem>;
    })}</ListGroup>
    <h3>{copy.contributorHeading}</h3><SupportingText>{copy.contributorRule}</SupportingText>
    <SupportingText>{ids.every(id=>details.collected.includes(id)) ?
      copy.contributorCount(display.number(details.amounts[0]?.overlap_count ?? 0),ids.map(id=>filedName(id,names[id])).join(copy.pairConjunction)) : copy.notCollectedAttribute}</SupportingText>
    {details.amounts.length>0 && <Table><caption>{copy.sortedContributions}</caption><thead><tr>
      <th scope="col">{copy.contributorHeading}</th><th scope="col">{copy.creditedCommittee}</th>
      <th scope="col">{copy.contributorAmount}</th><th scope="col">{copy.contributorShare}</th></tr></thead>
      <tbody>{details.amounts.map(row=><tr key={row.contributor+row.committee_id+row.currency}>
        <th scope="row">{copy.unnamedContributor(display.number(row.contributor))}</th><td>{filedName(row.committee_id,names[row.committee_id])}</td>
        <td>{display.currency(row.amount,row.currency,copy.noKnownAmount)}{row.evidence.map((e,i)=><SourceMarker key={i} citation={lineCitation(e)}/>)}</td>
        <td>{row.share===null ? copy.valueUnknown : <>{display.number(row.share)+"%"} <meter {...slot("contributorShareBar")} min={0} max={100} value={Number(row.share)} aria-label={copy.contributorShare}/></>}</td>
      </tr>)}</tbody></Table>}
  </section>;
}

export function ParticipantLocators({lines}:{lines:ParticipantLocator[]}) {
  const filedName=useFiledName();
  if (!lines.length) return null;
  return <section data-ui="ParticipantLocators"><h2>{copy.participantFilingLines}</h2><ListGroup as="ol">
    {lines.map(line=><ListGroupItem as="li" id={"participant-line-"+line.line_no} key={line.line_no}>
      {copy.participantLine(display.number(line.line_no))}{copy.separator}{filedName(line.committee_id,line.committee_name)}{copy.separator}
      {line.identifier ?? copy.participantRoles[line.role as keyof typeof copy.participantRoles]}{line.organization_name && <> {copy.separator}{filedName(line.organization_id!,line.organization_name)}</>}
      {line.currency && <> {copy.separator}{display.currency(line.amount,line.currency,copy.noKnownAmount)}</>}
    </ListGroupItem>)}</ListGroup></section>;
}
