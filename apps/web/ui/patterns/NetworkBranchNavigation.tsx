import {
  type OpenBranch,
  branchLimits,
  changeBranch,
} from "../../lib/networkBranches";
import { type Params, networkInspectionLink } from "../navigation";
import { copy } from "../copy";
import {
  BodyText,
  ResearchLink,
  MetricMethodLink,
  ResearchSection,
  SupportingText,
} from "../primitives/ResearchContent";
import { ListGroup, ListGroupItem } from "../primitives/bootstrap";

export function NetworkBranchNavigation({
  params,
  open,
  selected,
  expansionPath,
  limited,
}: {
  params: Params;
  open: OpenBranch[];
  selected: string;
  expansionPath?: string[];
  limited: boolean;
}) {
  const hasSpace = open.length < branchLimits.branches;
  const nextPath =
    expansionPath &&
    !open.some((b) => b.path.join(".") === expansionPath.join("."))
      ? expansionPath
      : null;
  if (!open.length && !nextPath) return null;
  const href = (path: string[], pages: number) =>
    networkInspectionLink(
      { ...params, branches: changeBranch(open, path, pages) },
      selected || undefined,
    );
  return (
    <section data-ui="NetworkBranchNavigation">
      <ResearchSection title={copy.networkBranchesHeading}>
        <MetricMethodLink metric="branch_order" />
        {nextPath && hasSpace && (
          <BodyText>
            <ResearchLink
              control="expand-network-branch"
              href={href(nextPath, 1)}
            >
              {copy.expandNetworkBranch}
            </ResearchLink>
          </BodyText>
        )}
        {open.length > 0 && (
          <ListGroup as="ul">
            {open.map((branch) => (
              <ListGroupItem as="li" key={branch.path.join(".")}>
                <ResearchLink
                  control="collapse-network-branch"
                  href={href(branch.path, 0)}
                >
                  {copy.collapseNetworkBranch(branch.name)}
                </ResearchLink>
                {branch.hasMore && branch.pages < branchLimits.pages && (
                  <BodyText>
                    <ResearchLink
                      control="load-more-network-neighbors"
                      href={href(branch.path, branch.pages + 1)}
                    >
                      {copy.moreNetworkNeighbors(branch.name)}
                    </ResearchLink>
                  </BodyText>
                )}
                {branch.hasMore && branch.pages === branchLimits.pages && (
                  <SupportingText>{copy.networkBranchPageLimit}</SupportingText>
                )}
              </ListGroupItem>
            ))}
          </ListGroup>
        )}
        {(!hasSpace || limited) && (
          <SupportingText>{copy.networkBranchViewLimit}</SupportingText>
        )}
      </ResearchSection>
    </section>
  );
}
