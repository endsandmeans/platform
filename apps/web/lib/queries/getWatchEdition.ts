import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { demo } from "../dataset";
import type { FeedEdition } from "../watchAtom";
import { rows } from "./client";

const maxTransactionId = BigInt("18446744073709551615");

function validSnapshot(snapshot: unknown): snapshot is string {
  // Validate the compiler's snapshot format before casting. PostgreSQL 16.16
  // can abort the reader transaction even inside pg_input_is_valid.
  if (typeof snapshot !== "string" || snapshot !== snapshot.trim() ||
      !/^[1-9][0-9]{0,19}:[1-9][0-9]{0,19}:(?:[1-9][0-9]{0,19}(?:,[1-9][0-9]{0,19})*)?$/.test(snapshot)) return false;
  const [lower, upper, active] = snapshot.split(":");
  const minimum = BigInt(lower), maximum = BigInt(upper);
  if (minimum > maximum || maximum > maxTransactionId) return false;
  let previous = minimum - BigInt(1);
  for (const transaction of active ? active.split(",") : []) {
    const id = BigInt(transaction);
    if (id <= previous || id >= maximum) return false;
    previous = id;
  }
  return true;
}

export async function getWatchEdition(): Promise<{directory: string; meta: FeedEdition; matchesTimeZone: boolean} | null> {
  const root = process.env.EM_WATCH_DIRECTORY;
  if (!demo || !root) return null;
  const receipt = await readFile(join(root,"current.json"),"utf8").then(JSON.parse).catch(() => null);
  if (!receipt || !process.env.EM_WATCH_COMPILER || receipt.compiler !== process.env.EM_WATCH_COMPILER) return null;
  if (typeof receipt.instance !== "string" || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(receipt.instance) ||
      !/^[a-f0-9]{64}$/.test(receipt.revision) || !/^em1-[0-9a-f]{24}$/.test(receipt.edition) ||
      !validSnapshot(receipt.snapshot)) return null;
  const [check] = await rows<{current:boolean; matches_time_zone:boolean}>(
    `SELECT api.watch_snapshot_current(w.id,$2::pg_snapshot)
        AND pg_snapshot_xmax($2::pg_snapshot)<=pg_snapshot_xmax(pg_current_snapshot())
        AND NOT EXISTS (SELECT FROM pg_snapshot_xip(pg_current_snapshot()) x(id)
                        WHERE pg_visible_in_snapshot(x.id,$2::pg_snapshot)) AS current,
        current_setting('TimeZone')=$3 AS matches_time_zone
     FROM api.watch_instance w WHERE w.id=$1::uuid`,
    [receipt.instance, receipt.snapshot, typeof receipt.time_zone === "string" ? receipt.time_zone : null],
  );
  if (!check?.current) return null;
  const directory = join(root,receipt.instance + "-" + receipt.edition + "-" + receipt.revision);
  const meta: FeedEdition | null = await readFile(join(directory,"edition.json"),"utf8").then(JSON.parse).catch(() => null);
  if (!meta || meta.edition !== receipt.edition || meta.revision !== receipt.revision) return null;
  return {directory, meta, matchesTimeZone: check.matches_time_zone === true};
}
