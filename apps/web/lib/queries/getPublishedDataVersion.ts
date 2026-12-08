import { demo } from "../dataset";
import { publicationVersionInSnapshot, rows } from "./client";
import { getWatchEdition } from "./getWatchEdition";

type EditionStamp = {instance:string; snapshot:string; day:string; time_zone:string; valid:boolean};
let remembered: {stamp:EditionStamp; version:string} | undefined;
const pendingVersions = new Map<string, Promise<string>>();

async function readCanonicalVersion(): Promise<string> {
  const [release] = await rows<{ data_version: string }>(
    "SELECT data_version FROM api.data_version", [], "published_data_version",
  );
  return release.data_version;
}

async function sharedSnapshotVersion(stamp: EditionStamp): Promise<string> {
  // Readers share a digest only for the same database snapshot, day and time zone.
  const key = JSON.stringify([stamp.instance, stamp.snapshot, stamp.day, stamp.time_zone]);
  const pending = pendingVersions.get(key);
  if (pending) return pending.catch(readCanonicalVersion);
  const version = readCanonicalVersion();
  pendingVersions.set(key, version);
  try {
    return await version;
  } finally {
    pendingVersions.delete(key);
  }
}

async function readPublishedDataVersion(): Promise<string> {
  if (!demo) return readCanonicalVersion();
  // Validate the saved stamp against this transaction. A write in another
  // database changes the cluster snapshot without changing this reader.
  const prior=remembered;
  const [stamp]=await rows<EditionStamp>(`
    SELECT w.id AS instance, pg_current_snapshot()::text AS snapshot, current_date::text AS day,
      current_setting('TimeZone') AS time_zone,
      w.id=$1::uuid AND current_date::text=$3 AND current_setting('TimeZone')=$4
        AND api.watch_snapshot_current(w.id,$2::pg_snapshot)
        AND pg_snapshot_xmax($2::pg_snapshot)<=pg_snapshot_xmax(pg_current_snapshot())
        AND NOT EXISTS (SELECT FROM pg_snapshot_xip(pg_current_snapshot()) x(id)
                        WHERE pg_visible_in_snapshot(x.id,$2::pg_snapshot)) AS valid
    FROM api.watch_instance w`,
    [prior?.stamp.instance ?? null, prior?.stamp.snapshot ?? null, prior?.stamp.day ?? null, prior?.stamp.time_zone ?? null],
  );
  if (stamp?.valid && prior) return prior.version;
  if (!stamp) return readCanonicalVersion();
  // Admit the receipt in this transaction before using its edition. A missing
  // or damaged publication leaves the canonical calculation available.
  const published = await getWatchEdition();
  const version = published?.matchesTimeZone ? published.meta.edition : await sharedSnapshotVersion(stamp);
  remembered = {stamp,version};
  return version;
}

export function getPublishedDataVersion(): Promise<string> {
  return publicationVersionInSnapshot(readPublishedDataVersion);
}
