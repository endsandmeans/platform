import { display } from "../format";
import { copy } from "../copy";
import { Nav } from "../primitives/bootstrap";
import { slot } from "../appearance";
import { researchLink, routes, type Params } from "../navigation";
import { ResearchLink } from "../primitives/ResearchContent";
export function NetworkDepthNavigation({
  params,
  depth,
  action = routes.network,
}: {
  params: Params;
  depth: number;
  action?: string;
}) {
  return (
    <Nav
      as="nav"
      data-ui="NetworkDepthNavigation"
      {...slot("networkDepthChoices")}
      aria-label={copy.networkDepthLabel}
    >
      {[1, 2, 3].map((d) => (
        <ResearchLink
          key={d}
          control="set-network-depth"
          current={d === depth}
          href={researchLink(action, params, { depth: String(d) })}
        >
          {display.number(d)} {d === 1 ? copy.degreeSingular : copy.degreePlural}
        </ResearchLink>
      ))}
    </Nav>
  );
}
