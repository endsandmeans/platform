import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";
import contract from "../../../../governance/watch-index-v1.json";

export type { SQLOutputValue } from "node:sqlite";

export function readWatchIndex(directory: string) {
  const database = new DatabaseSync(join(directory, "records.sqlite"), {readOnly: true});
  return {
    statement: (name: keyof typeof contract.queries) => database.prepare(contract.queries[name]),
    close: () => database.close(),
  };
}
