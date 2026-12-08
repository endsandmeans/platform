import { gunzipSync } from "node:zlib";
import type { Entity } from "../research";
import { collectPageEntityIds } from "./client";
import { getCurrentWatchIndex } from "./getCurrentWatchIndex";
import type { CompiledBeneficiaryStatement } from "./getBeneficiaryStatements";
import type { EntityAttribute } from "./getEntityAttributes";
import type { RecordedOutcome } from "./getRecordedOutcomes";
import type { EntityIdentifier } from "./types";

type OrganizationOverview = {
  identity: Entity;
  attributes: EntityAttribute[];
  events: RecordedOutcome[];
  identifiers: EntityIdentifier[];
  attachedSourceIds: string[];
  beneficiaries: CompiledBeneficiaryStatement[] | null;
};

export async function getCompiledOrganizationOverview(id: string): Promise<OrganizationOverview | undefined> {
  const index = await getCurrentWatchIndex();
  if (!index) return;
  try {
    const entry = index.statement("profileOrganizationOverview").get(id);
    if (!entry) return;
    if (!(entry.payload instanceof Uint8Array)) throw new Error("Invalid compiled organization overview");
    const overview = JSON.parse(gunzipSync(entry.payload).toString("utf8")) as OrganizationOverview;
    collectPageEntityIds(overview);
    return overview;
  } finally {
    index.close();
  }
}
