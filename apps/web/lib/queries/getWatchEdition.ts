import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { demo } from "../dataset";
import type { FeedEdition } from "../watchAtom";
import { rows } from "./client";

export async function getWatchEdition(): Promise<{directory: string; meta: FeedEdition} | null> {
  const root = process.env.EM_WATCH_DIRECTORY;
  if (!demo || !root) return null;
  const receipt = JSON.parse(await readFile(join(root,"current.json"),"utf8"));
  if (!process.env.EM_WATCH_COMPILER || receipt.compiler !== process.env.EM_WATCH_COMPILER) return null;
  if (!/^[0-9a-f-]{36}$/.test(receipt.instance) || !/^[a-f0-9]{64}$/.test(receipt.revision) || !/^em1-[0-9a-f]{24}$/.test(receipt.edition)) return null;
  const [check] = await rows<{current:boolean}>(
    `SELECT api.watch_snapshot_current(w.id,$2::pg_snapshot)
        AND pg_snapshot_xmax($2::pg_snapshot)<=pg_snapshot_xmax(pg_current_snapshot())
        AND NOT EXISTS (SELECT FROM pg_snapshot_xip(pg_current_snapshot()) x(id)
                        WHERE pg_visible_in_snapshot(x.id,$2::pg_snapshot)) AS current
     FROM api.watch_instance w WHERE w.id=$1::uuid`,
    [receipt.instance, receipt.snapshot],
  );
  if (!check?.current) return null;
  const directory = join(root,receipt.instance + "-" + receipt.edition + "-" + receipt.revision);
  const meta: FeedEdition = JSON.parse(await readFile(join(directory,"edition.json"),"utf8"));
  return meta.edition === receipt.edition && meta.revision === receipt.revision ? {directory,meta} : null;
}
