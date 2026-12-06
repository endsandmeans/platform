import { demo } from "./dataset";
import { filterArgs, type Params } from "./research";

// Only the built-in funding view is shared. Selections, free-form filters
// and individual reader paths never become cache keys.
export function fundingEdition(params: Params, edition: string) {
  const [category, ...otherFilters] = filterArgs(params);
  return demo && category === "funds" && !otherFilters.some(Boolean) ? edition : "";
}

export function editionValue<T>() {
  let current: { edition: string; value: Promise<T> } | undefined;
  return (edition: string, load: () => Promise<T>) => {
    if (current?.edition === edition) return current.value;
    const entry = { edition, value: load() };
    current = entry;
    entry.value.catch(() => { if (current === entry) current = undefined; });
    return entry.value;
  };
}
