"use client";
import { ExplainerLink } from "./MechanismExplainers";
import { focusMethod } from "../../lib/focusMethod";
import { MetricMethodLink } from "../primitives/ResearchContent";
import type { FocusResult } from "../../lib/queries/getFocusComparisons";
import { filterArgs, type Params } from "../../lib/research";
import { slot } from "../appearance";
import { calculationCitation, sourceCitation } from "../citations";
import { copy } from "../copy";
import { CitedValue } from "../primitives/Citations";
import { usePublishedEdition } from "../primitives/PublishedDataVersion";

export function FocusComparison({ result, params = {}, againstOrigin = false }: { result?: FocusResult; params?: Params; againstOrigin?: boolean }) {
  const edition = usePublishedEdition();
  if (!result || !edition) return null;
  const wording = copy.focusComparison;
  const filters = filterArgs(params);
  if (result.placeLabel) filters[3] = result.placeLabel;
  const labels = [wording.category, wording.from, wording.to, wording.place, wording.role];
  const scope = filters.flatMap((value, index) => value ? [labels[index] + " " + value] : []);
  const rate = result.percent === null ? wording.insufficient : wording.rate
    .replace("{different}", result.different_count).replace("{total}", result.total_count).replace("{percent}", result.percent);
  const endpoints = [
    { label: againstOrigin ? copy.fundingTree.origin : wording.payer, codes: result.payer_codes },
    { label: againstOrigin ? copy.fundingTree.node : wording.payee, codes: result.payee_codes },
  ];
  return (
    <small data-ui="FocusComparison" data-crosswalk-version={focusMethod.crosswalkVersion} {...slot("focusComparison")}>
      {wording[result.outcome]}{copy.separator}{wording.crosswalk.replace("{version}",focusMethod.crosswalkVersion)}
      {endpoints.map(({ label, codes }) => codes.length > 0 && (
        <span key={label}>
          {copy.separator}{label}{" "}
          {codes.map(row => <CitedValue key={row.attribute_id}
            value={[row.code, row.group].filter(Boolean).join(copy.separator)} citation={sourceCitation(row)} />)}
        </span>
      ))}
      {result.outcome !== "different" && <MetricMethodLink metric="stated_focus_rate" />}
      {result.outcome === "different" && <>
        {copy.separator}{wording.scope.replace("{day}",edition.day)}{copy.separator}{scope.join(copy.separator) || wording.all}
        {copy.separator}<CitedValue value={rate} citation={calculationCitation("stated_focus_rate", params, false)} />
      </>}
    {copy.separator}<ExplainerLink topic="focus_codes" />
    </small>
  );
}
