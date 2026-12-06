import { demo } from "../dataset";
import { rows } from "./client";

type EditionStamp = {instance:string; snapshot:string; day:string; valid:boolean};
let remembered: {stamp:EditionStamp; version:string} | undefined;

export async function getPublishedDataVersion(): Promise<string> {
  // Validate the saved stamp against this transaction. A write in another
  // database changes the cluster snapshot without changing this reader.
  const prior=remembered;
  const [stamp]=demo ? await rows<EditionStamp>(`
    SELECT w.id AS instance, pg_current_snapshot()::text AS snapshot, current_date::text AS day,
      w.id=$1::uuid AND current_date::text=$3 AND api.watch_snapshot_current(w.id,$2::pg_snapshot)
        AND pg_snapshot_xmax($2::pg_snapshot)<=pg_snapshot_xmax(pg_current_snapshot())
        AND NOT EXISTS (SELECT FROM pg_snapshot_xip(pg_current_snapshot()) x(id)
                        WHERE pg_visible_in_snapshot(x.id,$2::pg_snapshot)) AS valid
    FROM api.watch_instance w`,
    [prior?.stamp.instance ?? null, prior?.stamp.snapshot ?? null, prior?.stamp.day ?? null],
  ) : [];
  if (stamp?.valid && prior) return prior.version;
  const [release] = await rows<{ data_version: string }>(
    "SELECT data_version FROM api.data_version", [], "published_data_version",
  );
  if (stamp) remembered={stamp,version:release.data_version};
  return release.data_version;
}
