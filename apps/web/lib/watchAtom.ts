import { createHash } from "node:crypto";
import { atlasBrand } from "../ui/brand";
import { copy } from "../ui/copy";
import { display } from "../ui/format";
import { editionLink, type Edition } from "../ui/sharedView";
import { networkInspectionLink, routes, sourceEntryId } from "../ui/navigation";
import { attributeKeys, attributePolicy, attributeText, type AttributeKey } from "./organizationAttributes";
import { metricHref, metricName, metricVersion } from "./metrics";
import { mechanismVersionTag, patternThreshold } from "./mechanismMethods";
import { feedHref, type WatchScope } from "./watchScope";
import type { FeedOrg, FeedPage, FeedRecord } from "./queries/getWatchRecords";

export type FeedEdition = {edition: string; day: string; updated: string; revision:string; coverage:string|null};
const xml = (value: string) => value.replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, "")
  .replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const link = (href: string, text: string) => '<a href="' + xml(href) + '">' + xml(text) + '</a>';
const atomLink = (rel:string, href:string) => '<link rel="' + rel + '" href="' + xml(href) + '"/>';
const digest = (value:string) => createHash("sha256").update(value).digest("hex");

function strip(org: FeedOrg, edition: Edition, scope: WatchScope) {
  const profile = editionLink(routes.entity(org.id),edition);
  const records = Object.keys(scope.filters).length
    ? editionLink(networkInspectionLink({...scope.filters,focus:org.id,depth:"1"},"entity."+org.id),edition)
    : profile;
  const applicable = attributePolicy.types[org.kind as keyof typeof attributePolicy.types] ?? attributePolicy.types.organization;
  const rows = attributeKeys.map(field => {
    const values = org.attributes.filter(a => a.fact === field);
    const formatted = values.map(a => {
      const unit = a.unit && (field === "top_source_share" || field === "committee_layers") ? " " + copy.receiptCurrency(a.unit) : "";
      const value = field === "name" ? org.name : attributeText(a) + unit;
      const sources = a.sources.slice(0,1).map(s => link(editionLink(s,edition),copy.watch.source));
      const distribution = a.placement == null ? "" : Number(a.population) < attributePolicy.minimumPopulation
        ? copy.tooFewPeers(display.number(a.population)) :
        copy.populationPosition(display.number(a.population),display.number(Math.round(Number(a.placement)*100)),a.jurisdiction,org.kind)
          + (a.quartiles ? copy.separator + a.quartiles.map(v => display.number(v)).join(copy.separator) : "");
      return [xml(value), ...sources, xml(distribution)].filter(Boolean).join(" ");
    });
    return "<dt>" + xml(copy.organizationAttributeLabels[field as AttributeKey]) + "</dt><dd>" +
      (formatted.join(" · ") || xml(applicable.includes(field) ? copy.notCollectedAttribute : copy.notApplicableAttribute)) + "</dd>";
  });
  const labels = org.labels.map(l => link(editionLink(metricHref(l.method),edition),metricName(l.method)) +
    " " + xml(l.value + (l.method === "pass_through_spending" || l.method === "single_source_committee" ? "% " : " ") + l.unit) +
    " " + xml(copy.qualifyingOrganizations(display.number(l.scopeCount))) + " " + xml(patternThreshold(l.method)) +
    " " + l.sources.map(source => link(editionLink(source,edition),copy.watch.source)).join(" "));
  return "<h3>" + link(profile,org.name) + "</h3><p>" + link(records,copy.calculationRecordsLabel) + "</p><dl>" + rows.join("") +
    "<dt>" + xml(copy.mechanismHeading) + "</dt><dd>" + (labels.join(" · ") || xml(copy.noDocumentedMechanism)) + "</dd></dl>";
}

function recordHref(record: FeedRecord) {
  const base = routes.source(record.source);
  const [type, detail] = record.kind.split("/");
  if (type === "assertion") return base + "?assertion=" + encodeURIComponent(record.record);
  if (type === "attribute") return base + "#" + sourceEntryId("attribute", record.record);
  if (type === "event" || type === "objective" || type === "beneficiary")
    return base + "#" + sourceEntryId(type, detail);
  if (type === "participant" || type === "identifier") return base + "#participant-line-" + encodeURIComponent(detail);
  return base;
}

export function watchAtom(page: FeedPage, scope: WatchScope, meta: FeedEdition) {
  const edition = {version: meta.edition, day: meta.day};
  const canonical = feedHref(scope);
  const printScope = Object.entries(scope.filters).map(([k,v]) => k + "=" + v).join(", ") || copy.watch.all;
  const shared = new Map<string,string>();
  const entries = page.records.map(entry => {
    const href = editionLink(recordHref(entry),edition);
    const strips = entry.orgs.map(org => {
      if (!shared.has(org.id)) shared.set(org.id,strip(org,edition,scope));
      return shared.get(org.id)!;
    }).join("");
    return "<entry><id>urn:endsandmeans:record:" + digest(entry.source + "/" + entry.kind) + "</id><title>" +
      xml(entry.title) + "</title><updated>" + xml(entry.updated) + "</updated>" + atomLink("alternate",href) +
      "<rights>" + xml([entry.attribution,entry.terms].filter(Boolean).join(" · ")) + "</rights>" +
      '<summary type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml"><p>' + link(href,entry.locator) +
      "</p><p>" + xml(copy.publisherFilingClock + " " + (entry.filing_clock ?? copy.valueUnknown)) +
      xml(copy.separator + copy.siteReleaseClock + " " + (entry.release_clock ?? copy.valueUnknown)) +
      "</p><p>" + link(editionLink(metricHref("organization_attributes"),edition),metricName("organization_attributes")) +
      " · " + xml(copy.watch.attributeScope + " · " + printScope) + "</p>" + (strips || xml(copy.watch.noOrganization)) +
      "</div></summary></entry>";
  });
  return '<?xml version="1.0" encoding="utf-8"?><feed xmlns="http://www.w3.org/2005/Atom" xmlns:em="urn:endsandmeans:watch:v1">' +
    "<id>urn:endsandmeans:feed:" + digest(feedHref({...scope,page:1})) + "</id><title>" + xml(page.title) + "</title><author><name>" +
    xml(atlasBrand.name) + "</name></author><updated>" + xml(meta.updated) + "</updated><subtitle>" + xml(copy.watch.subtitle + " " + copy.filingCoverage + " " + (meta.coverage ?? copy.valueUnknown)) +
    "</subtitle>" + atomLink("self",canonical) + (page.more ? atomLink("next",feedHref({...scope,page:scope.page+1})) : "") +
    (scope.page > 1 ? atomLink("previous",feedHref({...scope,page:scope.page-1})) : "") +
    '<em:edition feed-revision="' + xml(meta.revision) + '" day="' + xml(meta.day) + '" method="' + metricVersion("watch_publication") + '" attribute-version="' +
    metricVersion("organization_attributes") + '" labels="' + xml(mechanismVersionTag()) + '" scope="' + xml(printScope) + '">' +
    xml(meta.edition) + "</em:edition>" + entries.join("") + "</feed>";
}
