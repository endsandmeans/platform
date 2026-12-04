import { copy } from "../copy";
import { Nav } from "../primitives/bootstrap";
import { slot } from "../appearance";
import { researchLink, routes, type Params } from "../navigation";
import { ResearchLink } from "../primitives/ResearchContent";
export function NetworkDepthNavigation({
  params,
  depth,
}: {
  params: Params;
  depth: number;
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
          href={researchLink(routes.network, params, { depth: String(d) })}
        >
          {d} {d === 1 ? copy.degreeSingular : copy.degreePlural}
        </ResearchLink>
      ))}
    </Nav>
  );
}
