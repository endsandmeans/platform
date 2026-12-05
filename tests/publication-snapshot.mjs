import assert from "node:assert/strict";
import { once } from "node:events";
import { getPublishedDataVersion } from "../apps/web/lib/queries/getPublishedDataVersion.ts";
import { loadNetworkView } from "../apps/web/lib/networkView.ts";
import { getNetworkExportRecords } from "../apps/web/lib/queries/getNetworkExportRecords.ts";
import { getClaim } from "../apps/web/lib/queries/getClaim.ts";
import { withReaderSnapshot } from "../apps/web/lib/queries/withReaderSnapshot.ts";

const claim = process.argv[2];
let original, focus, selectedIds;
await withReaderSnapshot(async () => {
  original = await getPublishedDataVersion();
  const [record] = await getClaim(claim);
  focus = record.subject;
  const view = await loadNetworkView({focus, depth: "2"});
  selectedIds = view.edges.map(edge => edge.id);
  assert.ok(selectedIds.includes(claim));
  const admitted = await getNetworkExportRecords(focus, selectedIds, original);
  assert.equal(admitted.status, "available");
  const changed = once(process.stdin, "data");
  process.stdout.write("snapshot open\n");
  await changed;
  assert.equal(await getPublishedDataVersion(), original);
  assert.equal((await getClaim(claim)).length, 1);
});
await withReaderSnapshot(async () => {
  assert.notEqual(await getPublishedDataVersion(), original);
  assert.equal((await getClaim(claim)).length, 0);
  // A bare download pins its initial traversal internally. A change between
  // traversal and serialization must withhold the entire earlier selection.
  assert.deepEqual(await getNetworkExportRecords(focus, selectedIds, original), {status: "edition_changed"});
});
process.exit(0);
