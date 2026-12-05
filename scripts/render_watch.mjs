// Render the same serializer and registered query used by the HTTP reader.
import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { getWatchRecords } from "../apps/web/lib/queries/getWatchRecords.ts";
import { watchAtom } from "../apps/web/lib/watchAtom.ts";

const directory = process.argv[2];
const meta = JSON.parse(readFileSync(join(directory,"edition.json"),"utf8"));
const { queries } = JSON.parse(readFileSync("governance/watch-index-v1.json","utf8"));
const database = new DatabaseSync(join(directory,"records.sqlite"), {readOnly:true});
try {
  for (const [kind, query] of [["organization",queries.organizations],["race",queries.races]]) {
    mkdirSync(join(directory,kind));
    for (const {id} of database.prepare(query).iterate()) {
      const scope = {kind,id,page:1,filters:{}};
      const page = getWatchRecords(directory,scope);
      writeFileSync(join(directory,kind,id+".atom.gz"),gzipSync(watchAtom(page,scope,meta),{level:3}));
    }
  }
} finally {
  database.close();
}
