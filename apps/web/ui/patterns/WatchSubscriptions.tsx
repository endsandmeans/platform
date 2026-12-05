import type { Subscription } from "../../lib/queries/getWatchSubscriptions";
import type { Params } from "../../lib/research";
import { feedHref, filterSubscription } from "../../lib/watchScope";
import { copy } from "../copy";
import { routes } from "../navigation";
import { ResearchLink } from "../primitives/ResearchLink";

export function WatchSubscriptions({items = [], filters}: {items?:Subscription[]; filters?:Params}) {
  const subjects = new Map<string,Subscription[]>();
  for (const item of items) {
    const assignments = subjects.get(item.id) ?? [];
    assignments.push(item);
    subjects.set(item.id,assignments);
  }
  return <div data-ui="WatchSubscriptions">
    {filters && <ResearchLink control="subscribe-filing-filter" href={filterSubscription(filters)}>{copy.watch.filter}</ResearchLink>}
    {[...subjects.values()].map(assignments => {
      const item = assignments[0];
      return <div key={item.id}>
        <ResearchLink control="subscribe-filing-scope" href={feedHref({kind:item.kind,id:item.id,page:1,filters:{}})}>
          {item.kind === "race" ? copy.watch.race + copy.separator + item.name : copy.watch.organization}
        </ResearchLink>
        {assignments.map(row => row.source_id && row.locator && <span key={row.source_id+row.locator} id={row.local_declaration ? row.locator : undefined}>
          {copy.separator}<ResearchLink control="inspect-contest-assignment" href={routes.source(row.source_id)+"#"+encodeURIComponent(row.locator)}>
            {row.locator}
          </ResearchLink>
        </span>)}
      </div>;
    })}
  </div>;
}
