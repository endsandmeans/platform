import { ExplainerLink } from "./MechanismExplainers";
import type { FundingTreeData, TreeLine } from "../../lib/queries/getFundingTree";
import type { Entity, Params } from "../../lib/research";
import metrics from "../metric-registry.json";
import { slot } from "../appearance";
import { calculationCitation, sourceCitation } from "../citations";
import { copy } from "../copy";
import { filterFields, queryValue, routes } from "../navigation";
import { display } from "../format";
import { ListGroup, ListGroupItem } from "../primitives/bootstrap";
import { CitedValue, SourceMarker } from "../primitives/Citations";
import { MetricMethodLink, ResearchLink, SupportingText } from "../primitives/ResearchContent";
import { FocusComparison } from "./FocusComparison";

const words = copy.fundingTree;
const policy = metrics.funding_tree["1"].parameters;
const nodeAnchor = (id: string) => "funding-tree-node-" + id;

export function FundingTree({origin,tree,params}: {origin:Entity; tree:FundingTreeData; params:Params}) {
  const ledger = (id: string, direction: string, currency?: string, partial = false) =>
    calculationCitation("funding_tree",{...params,entity:id,direction,currency},partial);

  function treeHref(id: string, after?: string) {
    const query = new URLSearchParams();
    for (const key of filterFields) {
      const value = queryValue(params,key);
      if (value) query.set(key,value);
    }
    if (after) query.set("after",after);
    return routes.fundingTree(id) + "?" + query;
  }

  function payment(edge: TreeLine) {
    const dates = [...new Set([edge.first_period,edge.last_period].filter(Boolean))];
    const activity = [
      edge.independent_expenditure ? words.independent : null,
      edge.indicator ? (edge.candidate ? words[edge.indicator].replace("{candidate}",edge.candidate) : copy.filedIndicator + copy.separator + edge.indicator) : null,
      edge.purpose_code ? words.purposeCode + " " + edge.purpose_code : null,
      edge.purpose,
    ].filter(Boolean);
    const percent = (value: string | null) => value === null ? words.unknown : display.number(value) + "%";
    return <div data-assertion={edge.assertion_id}>
      <CitedValue value={copy.markUnreconciled(display.currency(edge.amount,edge.currency,copy.amountUndisclosed),edge.unreconciled)}
        citation={sourceCitation(edge)} />
      {copy.separator}{dates.length ? dates.map(day => display.period(day)).join(copy.separator) : copy.dateUnknown}
      <div>{words.incoming}{copy.separator}<CitedValue value={percent(edge.in_share)} citation={ledger(edge.payee,"incoming",edge.currency,edge.in_share === null)} /></div>
      <div>{words.out}{copy.separator}{edge.payer
        ? <CitedValue value={percent(edge.out_share)} citation={ledger(edge.payer,"outgoing",edge.currency,edge.out_share === null)} />
        : words.unknown}</div>
      {edge.independent_expenditure && <ExplainerLink topic="independent_expenditures" />}
      {activity.length > 0 && <div>{words.activity}{copy.separator}
        <CitedValue value={activity.join(copy.separator)} citation={sourceCitation(edge)} /></div>}
    </div>;
  }

  function branch(edge: TreeLine) {
    const first = tree.nodes.get(edge.payee)!.entry === edge.assertion_id;
    return <ListGroupItem as="li" key={edge.assertion_id}>
      {first ? node(edge.payee,edge.payee_name,edge) : <>
        <ResearchLink control="revisit-funding-tree-node" href={"#"+nodeAnchor(edge.payee)}>
          {tree.cycles.has(edge.assertion_id) ? words.cycle : words.repeat}{copy.separator}{edge.payee_name}
        </ResearchLink>
        {payment(edge)}
      </>}
    </ListGroupItem>;
  }

  function node(id: string, name: string, edge?: TreeLine) {
    const item = tree.nodes.get(id)!;
    const focus = tree.comparisons.get(id);
    const statements = tree.objectives.filter(fact => fact.entity_id === id && fact.form !== "not_disclosed");
    let leafText = words.empty;
    if (item.depth === policy.defaultDepth) leafText = words.depth.replace("{depth}",display.number(policy.defaultDepth));
    if (tree.limited && item.depth === 0 && params.after) leafText = words.endPage;
    const small = item.outgoing.filter(row => row.small);
    return <div id={nodeAnchor(id)} data-tree-node={id} tabIndex={-1}>
      <CitedValue value={name} citation={sourceCitation(edge ? {source_id:edge.name_source_id,attribute_id:edge.name_attribute_id} : origin)} />
      {edge && payment(edge)}
      {statements.map(fact => <div key={fact.source_id + "/" + fact.objective_ordinal}>
        <CitedValue value={fact.statement} citation={sourceCitation(fact)} /></div>)}
      <FocusComparison result={focus} params={params} againstOrigin />
      {item.undisclosed.length > 0 && <ListGroup as="ul" role="list">{item.undisclosed.map(receipt => <ListGroupItem as="li" key={receipt.assertion_id}>
        {words.received}{copy.separator}{words.notDisclosed}{copy.separator}{words.missing}
        <ExplainerLink topic="nonprofit_disclosure" />
        {payment(receipt)}
      </ListGroupItem>)}</ListGroup>}
      {item.outgoing.length > 0 ? <ListGroup as="ul" role="list">
        {item.outgoing.filter(row => !row.small).map(branch)}
        {small.length > 0 && <ListGroupItem as="li"><details><summary data-control="expand-smaller-tree-transfers">
          {copy.smallerTransferCount(small.length)}</summary><ListGroup as="ul" role="list">{small.map(branch)}</ListGroup></details></ListGroupItem>}
      </ListGroup> : null}
      {item.outgoing.length === 0 && !(tree.limited && item.depth > 0) &&
        <SupportingText>{leafText}</SupportingText>}
      {edge && (tree.limited || item.depth === policy.defaultDepth) &&
        <ResearchLink control="continue-funding-tree" href={treeHref(id)}>{words.continueFrom.replace("{name}",name)}</ResearchLink>}
    </div>;
  }

  return <section data-ui="FundingTree" {...slot("fundingTree")}>
    <MetricMethodLink metric="funding_tree" />
    {tree.limited && <MetricMethodLink metric="funding_tree_page" />}
    {tree.limited && <SupportingText>{words.limit.replace("{pageSize}",display.number(metrics.funding_tree_page["1"].parameters.pageSize)).replace("{maximumLines}",display.number(policy.maximumLines))}{copy.separator}{words.ledger}
      <SourceMarker citation={ledger(origin.id,"outgoing")} /></SupportingText>}
    <ListGroup as="ul" role="list"><ListGroupItem as="li">{node(origin.id,origin.name)}</ListGroupItem></ListGroup>
    {params.after && <ResearchLink control="first-funding-tree-page" href={treeHref(origin.id)}>{words.first}</ResearchLink>}
    {tree.next && <ResearchLink control="next-funding-tree-page" href={treeHref(origin.id,tree.next)}>{words.next}</ResearchLink>}
  </section>;
}
