import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../scripts/spec.mjs", import.meta.url));
test("spec checks rendered text, note locations and site changes independently of earlier commits", () => {
  const scratch = path.resolve(".scratch/spec-test");
  mkdirSync(scratch, { recursive: true });
  const cwd = mkdtempSync(path.join(scratch, "repo-"));
  const run = (cmd, ...args) => spawnSync(cmd, args, { cwd, encoding: "utf8" });
  const git = (...args) => assert.equal(run("git", "-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", ...args).status, 0);
  const spec = (...args) => run(process.execPath, script, ...args);
  const write = (name, value) => writeFileSync(path.join(cwd, name), value);
  try {
    git("init", "-q");
    mkdirSync(path.join(cwd, "docs"));
    mkdirSync(path.join(cwd, "apps"));
    const block = {text:"Documented record."};
    const data = {format:"ends-and-means.spec/1", noteLabel:"Supplement", nodes:[{id:"sample",level:1,title:"Sample",blocks:[block]}]};
    const save = () => write("docs/spec.json", JSON.stringify(data));
    save();
    assert.equal(spec("render").status, 0);
    assert.equal(spec("check").status, 0);
    git("add", "."); git("commit", "-qm", "Initial specification");
    git("tag", "baseline");
    write("docs/guide.md", "Notes");
    assert.equal(spec("changed", "baseline").status, 0);
    write("docs/spec.md", "stale");
    assert.match(spec("check").stderr, /out of date/);
    block.notes = [{ref:"1",line:0.5}]; save();
    assert.match(spec("check").stderr, /line out of range/);
    delete block.notes; save(); spec("render");
    write("apps/reader.js", "export default 1");
    assert.notEqual(spec("changed", "baseline").status, 0);
    data.revisions = [{nodes:["sample"], summary:"Add reader."}]; save();
    assert.equal(spec("changed", "baseline").status, 0);
    git("add", "."); git("commit", "-qm", "Add reader");
    write("apps/reader.js", "export default 2");
    assert.notEqual(spec("changed", "baseline").status, 0);
    git("add", "."); git("commit", "-qm", "Unrecorded change");
    assert.notEqual(spec("changed", "baseline").status, 0);
  } finally { rmSync(cwd, { recursive:true, force:true }); }
});
