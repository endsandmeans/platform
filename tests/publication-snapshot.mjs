import assert from "node:assert/strict";
import { once } from "node:events";
import pg from "pg";
import { getPublishedDataVersion } from "../apps/web/lib/queries/getPublishedDataVersion.ts";
import { loadNetworkView } from "../apps/web/lib/networkView.ts";
import { getNetworkExportRecords } from "../apps/web/lib/queries/getNetworkExportRecords.ts";
import { getClaim } from "../apps/web/lib/queries/getClaim.ts";
import { getClaimCitations } from "../apps/web/lib/queries/getClaimCitations.ts";
import { withReaderSnapshot } from "../apps/web/lib/queries/withReaderSnapshot.ts";
import { getWatchEdition } from "../apps/web/lib/queries/getWatchEdition.ts";
import { rows } from "../apps/web/lib/queries/client.ts";

const claim = process.argv[2];
let original, focus, selectedIds;
const query = pg.Client.prototype.query;
let calculations = 0;
let stampReads = 0;
pg.Client.prototype.query = function(config, ...args) {
  if (config?.name === "published_data_version") calculations += 1;
  if (typeof config === "string" && config.includes("pg_current_snapshot()::text AS snapshot")) stampReads += 1;
  return query.call(this, config, ...args);
};
if (claim === "--version") {
  const [expected, count, timeZone] = process.argv.slice(3);
  await withReaderSnapshot(async () => {
    if (timeZone) await rows("SELECT set_config('TimeZone',$1,true)", [timeZone]);
    const versions = await Promise.all([getPublishedDataVersion(), getPublishedDataVersion()]);
    assert.deepEqual(versions, [expected, expected]);
    assert.equal(stampReads, 1, "concurrent version reads must share the edition stamp lookup");
    assert.equal(calculations, Number(count));
  }, "2019-12-31");
  process.exit(0);
}
await withReaderSnapshot(async () => {
  let duplicate;
  [original, duplicate] = await Promise.all([getPublishedDataVersion(), getPublishedDataVersion()]);
  assert.equal(duplicate, original);
  assert.equal(calculations, 0);
  const [record] = await getClaim(claim);
  const [reference] = await rows("SELECT documentation FROM api.relationship_documentation WHERE assertion_id=$1", [claim]);
  assert.deepEqual(record.documentation, reference.documentation);
  for (const assertion of [claim, process.argv[3]]) {
    const originalCitations = await rows(`SELECT e.stance,e.locator,e.assertion_id,e.source_id,s.*
      FROM api.evidence e JOIN api.source s ON (s.dataset,s.id)=(e.dataset,e.source_id)
      WHERE e.assertion_id=$1 ORDER BY e.stance,s.id`, [assertion]);
    assert.ok(originalCitations.length);
    assert.deepEqual(await getClaimCitations(assertion), originalCitations);
  }
  focus = record.subject;
  const view = await loadNetworkView({focus, depth: "2"});
  selectedIds = view.edges.map(edge => edge.id);
  assert.ok(selectedIds.includes(claim));
  const admitted = await getNetworkExportRecords(focus, selectedIds, original);
  assert.equal(admitted.status, "available");
  const changed = once(process.stdin, "data");
  process.stdout.write("snapshot open\n");
  await changed;
  assert.equal(await getWatchEdition(), null);
  assert.equal(await getPublishedDataVersion(), original);
  assert.equal(stampReads, 1);
  assert.equal((await getClaim(claim)).length, 1);
});
await withReaderSnapshot(async () => {
  assert.notEqual(await getPublishedDataVersion(), original);
  assert.equal(stampReads, 2);
  assert.equal(calculations, 0);
  assert.equal((await getClaim(claim)).length, 0);
  // A bare download pins its initial traversal internally. A change between
  // traversal and serialization must withhold the entire earlier selection.
  assert.deepEqual(await getNetworkExportRecords(focus, selectedIds, original), {status: "edition_changed"});
});
process.exit(0);
