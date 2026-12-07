import { getCurrentWatchIndex } from "./getCurrentWatchIndex";
import type { SQLOutputValue } from "./watchIndex";

type FilingRows = Record<string, SQLOutputValue>[];
type ProfileDisclosureHistory = {
  transfers?: FilingRows;
  details?: {attributes: FilingRows; typed: FilingRows};
};

export async function getCompiledProfileDisclosureHistory(id: string): Promise<ProfileDisclosureHistory | undefined> {
  const index = await getCurrentWatchIndex();
  if (!index) return;
  try {
    const profile = {organization:id};
    const transfers = index.statement("profileTransferHistoryCoverage").get()
      ? index.statement("profileTransferHistory").all(profile) : undefined;
    // A resolved organization can keep equally ranked versions from separate filings.
    const details = index.statement("profileFilingDetailsCoverage").get(profile) ? {
      attributes: index.statement("profileAttributeHistory").all(id),
      typed: index.statement("profileTypedDisclosureHistory").all(id),
    } : undefined;
    return {transfers,details};
  } finally {
    index.close();
  }
}
