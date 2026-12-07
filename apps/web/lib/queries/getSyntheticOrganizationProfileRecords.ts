import { rows } from "./client";
import type { Edge } from "../research";
import type { EntityTransferTotal } from "./types";
import type { TransferFilingFields } from "./getDiagramTransfers";

type ProfileRecords = {edges: Edge[]; totals: EntityTransferTotal[]; transfer_fields: TransferFilingFields[]};

export async function getSyntheticOrganizationProfileRecords(id: string): Promise<ProfileRecords | undefined> {
  const [records] = await rows<ProfileRecords>(
    "SELECT * FROM api.synthetic_organization_profile_records($1::uuid)", [id],
  );
  return records;
}
