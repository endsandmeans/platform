import { getCurrentWatchIndex } from "./getCurrentWatchIndex";
import { rows } from "./client";
export type FilterOption = {
  key: string;
  value: string;
  label: string;
  code: string | null;
  code_scheme: string | null;
  reference_url: string | null;
  locator: string | null;
};

export async function getFilterOptions(): Promise<FilterOption[]> {
  const index = await getCurrentWatchIndex();
  try {
    const options = index?.statement("researchFilterOptions").get();
    if (options) return JSON.parse(String(options.payload)) as FilterOption[];
  } finally {
    index?.close();
  }
  return rows<FilterOption>(`SELECT * FROM api.research_filter_option
    /* metric:filter_order */ ORDER BY key,label,value`, [], "research_filter_options");
}
