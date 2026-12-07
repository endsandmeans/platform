import { demo } from "../dataset";
import { type MechanismId } from "../mechanismMethods";
import { getMechanismLabels, type MechanismLabel } from "./getMechanismLabels";
import { filterArgs, type Params } from "../research";
import { getCompiledPublicEntry } from "./getCompiledPublicEntry";
import { getPublicSingleSourcePopulation } from "./getPublicSingleSourcePopulation";
import { getPublicMixedPatterns } from "./getPublicMixedPatterns";
import { rows } from "./client";

export async function getPatternLedger(method:MechanismId, params:Params, edition:string, after:string): Promise<{organizations:{id:string;name?:string;labels:MechanismLabel[]}[];next:string|null}> {
  if (!demo) return {organizations:[],next:null};
  let certified:string[] | null = null;
  let mixed:Awaited<ReturnType<typeof getPublicMixedPatterns>> | undefined;
  if (!filterArgs(params).some(Boolean)) {
    const index = await getCompiledPublicEntry();
    if (index && !index.counts[method]) return {organizations:[],next:null};
    if (!index) certified = await getPublicSingleSourcePopulation();
    if (!certified) mixed = await getPublicMixedPatterns({method, after});
  }
  if (certified && method !== "single_source_committee") return {organizations:[],next:null};
  const fullLabels = certified || mixed ? [] :
    (await getMechanismLabels(null,params,edition)).filter(label => label.method === method);
  const ids = mixed?.page ?? (certified ?? [...new Set(fullLabels.map(label => label.entity_id))])
    /* metric:pattern_organization_order */.sort().filter(id => id > after);
  const page = ids.slice(0,25);
  const labels = certified && page.length ? (await rows<Omit<MechanismLabel,"method"|"scope_count">>(
    "SELECT * FROM api.public_single_source_evidence($1::uuid[])",[page],
  )).map(row => ({...row,method,scope_count:String(certified.length)})) :
    mixed && page.length && !mixed.ledger.length
      ? (await getPublicMixedPatterns({method, targets:page, populationCounts:mixed.counts})).ledger
      : mixed?.ledger ?? fullLabels;
  const names = page.length ? await rows<{id:string;name:string}>(
    "SELECT id,name FROM api.entity WHERE id=ANY($1::uuid[])",[page]) : [];
  const byId = new Map(names.map(row => [row.id,row.name]));
  return {
    organizations: page.map(id => ({id,name:byId.get(id),labels:labels.filter(label => label.entity_id === id)})),
    next: ids.length > page.length ? page[page.length-1] : null,
  };
}
