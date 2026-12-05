// Compare the scoped filing ledger with the profile method on the same
// reader and snapshot. Include an empty period and the signed, unknown and
// self-transfer records exercised by the accounting fixture.
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";
import { getScopedWatchPage } from "../apps/web/lib/queries/getScopedWatchPage.ts";
import { getOrganizationComparison } from "../apps/web/lib/queries/getOrganizationComparison.ts";
import { withReaderSnapshot } from "../apps/web/lib/queries/withReaderSnapshot.ts";

const directory = process.argv[2];
const index = new DatabaseSync(join(directory,"records.sqlite"),{readOnly:true});
try {
  const subjects = index.prepare("SELECT id,name,kind FROM org WHERE local_cash=1 ORDER BY id").all();
  assert.ok(subjects.length,"Expected organizations with scoped cash rows");
  for (const filters of [
    {category:"funds"}, {from:"2034-06-12",to:"2034-06-12"},
    {category:"funds",from:"2050-01-01"}, {role:"funding_origin"},
  ]) {
    await withReaderSnapshot(async () => {
      const ids = subjects.map(org=>org.id);
      const expected = await getOrganizationComparison(ids,filters);
      const page = {title:"",more:false,records:[{orgs:subjects.map(org=>({...org,attributes:[],labels:[],localCash:true}))}]};
      const scope = {kind:"filter",id:"",page:1,filters};
      await getScopedWatchPage(directory,page,scope,"");
      for (const org of page.records[0].orgs) {
        const canonical = expected.filter(row=>row.entity_id===org.id && ["spending","receipts","top_source_share"].includes(row.fact));
        const values = rows => rows.map(({fact,value,unit})=>[fact,unit,value]).sort();
        assert.deepEqual(values(org.attributes),values(canonical),JSON.stringify({id:org.id,filters}));
        for (const row of org.attributes) {
          const field = canonical.find(other=>other.fact===row.fact && other.unit===row.unit);
          const evidence = field.evidence.flat();
          assert.ok(evidence.some(item=>row.sources.includes("/source/"+item.source_id+"?assertion="+item.assertion_id)));
        }
      }
    });
  }
  console.log("Scoped cash rows and filing citations match the canonical comparison in four scopes.");
} finally {
  index.close();
}
