import assert from "node:assert/strict";
import { once } from "node:events";
import { getPublishedDataVersion } from "../apps/web/lib/queries/getPublishedDataVersion.ts";
import { getClaim } from "../apps/web/lib/queries/getClaim.ts";
import { withReaderSnapshot } from "../apps/web/lib/queries/withReaderSnapshot.ts";

const claim = process.argv[2];
let original;
await withReaderSnapshot(async () => {
  original = await getPublishedDataVersion();
  assert.equal((await getClaim(claim)).length, 1);
  const changed = once(process.stdin, "data");
  process.stdout.write("snapshot open\n");
  await changed;
  assert.equal(await getPublishedDataVersion(), original);
  assert.equal((await getClaim(claim)).length, 1);
});
await withReaderSnapshot(async () => {
  assert.notEqual(await getPublishedDataVersion(), original);
  assert.equal((await getClaim(claim)).length, 0);
});
process.exit(0);
