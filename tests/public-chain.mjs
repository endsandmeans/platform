import assert from "node:assert/strict";
import { explainerArticle, explainerEdition, explainerTopics, hasExplainerSources } from "../apps/web/lib/mechanismExplainers.ts";
import test from "node:test";
import { publicChain, renderCitedTokens } from "../apps/web/lib/publicChain.ts";
import { wordingViolations } from "../scripts/check-public-wording.mjs";

const id = i => "00000000-0000-0000-0000-" + String(i).padStart(12, "0");
function edge(i) {
  return {id:id(i),assertion_id:id(i),subject:id(i+10),object:id(i+11),src:"Payer",dst:"Recipient",
    source_id:id(20),src_attribute_id:id(31),dst_attribute_id:id(32),src_source_id:id(21),dst_source_id:id(22),
    amount:"123456789123456789.01",currency:"USD",classification:"documented",challenged:false};
}
test("a chain reproduces in payment order, including every evidence link and the entire amount", () => {
  const path=[edge(1),edge(2)];
  const result=publicChain(path,false);
  assert.equal(result.length,2);
  assert.deepEqual(publicChain(path,false),result);
  assert.deepEqual(publicChain([...path].reverse(),true),result);
  const [amount,payer,recipient]=result[0].filter(token=>typeof token!=="string");
  assert.match(payer.href,new RegExp(id(31)));
  assert.match(recipient.href,new RegExp(id(32)));
  assert.match(amount.href,new RegExp(id(1)));
  assert.equal(amount.text,"123,456,789,123,456,789.01 USD");
  const dated = publicChain([{...edge(1),filter_start_period:"2025-Q2"},edge(2)],false);
  const period = dated[0].find(part => typeof part !== "string");
  assert.equal(period.text,"2025-Q2");
  assert.equal(period.href,amount.href);
  for(const patch of [{source_id:null},{src_attribute_id:null},{amount:null},{challenged:true},{assertion_id:id(77)},{subject:id(74)}])
    assert.deepEqual(publicChain([edge(1),{...edge(2),...patch}],false),[]);
});
test("a literal number or a dynamic amount without a citation cannot render", () => {
  assert.throws(() => renderCitedTokens(["with 90 percent"], {}), /Uncited number/);
  assert.throws(() => renderCitedTokens(["$amount"], {$amount:{text:"100 USD",href:""}}), /Missing cited/);
});
test("registered wording check catches case, punctuation and phrase boundaries", () => {
  assert.deepEqual(wordingViolations(["It was BOUGHT.", "the front-group"]),["bought","front group"]);
  assert.deepEqual(wordingViolations("The secretary reported a payment."),[]);
});

test("every explainer requires resolved citations on every paragraph", () => {
  for (const topic of explainerTopics) {
    const article = explainerArticle(topic, "1");
    assert.ok(article);
    for (const citations of [[], ["unregistered-source"], ["toString"]]) {
      const broken = structuredClone(article);
      broken.paragraphs.at(-1).citations = citations;
      assert.equal(hasExplainerSources(broken, explainerEdition("1")), false);
    }
    assert.equal(explainerArticle(topic, "2"), undefined);
  }
  assert.equal(explainerArticle("constructor", "1"), undefined);
});
