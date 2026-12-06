import { ExplainerLink } from "./MechanismExplainers";
import { publicChain } from "../../lib/publicChain";
import type { PublicChainStep } from "../../lib/publicChain";
import { BodyText, MetricMethodLink, ResearchLink } from "../primitives/ResearchContent";

export function PublicChainSummary({ path, incoming }: { path: PublicChainStep[]; incoming: boolean }) {
  const sentences = publicChain(path, incoming);
  if (!sentences.length) return null;
  return (
    <div data-ui="PublicChainSummary">
      {sentences.map((parts, index) => (
        <BodyText key={index}>
          {parts.map((part, token) => typeof part === "string" ? part : (
            <ResearchLink key={token} control="inspect-chain-token" href={part.href}>
              {part.text}
            </ResearchLink>
          ))}
          {" "}<MetricMethodLink metric="cited_chain_summary" />
        {" "}<ExplainerLink topic="earmarked_funds" />
        </BodyText>
      ))}
    </div>
  );
}
