"use client";
import { createContext, useContext,type ReactNode } from "react";
import type {FiledIdentifier} from "../../lib/queries/getPageIdentifiers";
import {copy} from "../copy";
import {slot} from "../appearance";
const Identifiers=createContext<ReadonlyMap<string,FiledIdentifier[]>>(new Map());

export function OfficialIdentifierScope({records,children}:{records:FiledIdentifier[];children:ReactNode}) {
  const grouped=new Map<string,FiledIdentifier[]>();
  for (const record of records) {
    const list=grouped.get(record.entity_id) ?? [];
    list.push(record);
    grouped.set(record.entity_id,list);
  }
  return <Identifiers value={grouped}><div data-ui="OfficialIdentifierScope">{children}</div></Identifiers>;
}
export const useOfficialIdentifiers=()=>useContext(Identifiers);
export const identifierText = (records:FiledIdentifier[]|undefined) => {
  return records?.map(r=>r.namespace+" "+r.identifier).join(copy.separator) ?? "";
}
export const useFiledName = () => {
  const identifiers=useOfficialIdentifiers();
  return (entity:string,name:string) => [name,identifierText(identifiers.get(entity))].filter(Boolean).join(" ");
};
export function OfficialName({entity,name,plain=false}:{entity:string;name:string;plain?:boolean}) {
  const ids=useOfficialIdentifiers().get(entity);
  if (plain) return <>{[name,identifierText(ids)].filter(Boolean).join(" ")}</>;
  return <span data-ui="OfficialName">{name}{ids?.length ? <small {...slot("officialIdentifierSuffix")}> {identifierText(ids)}</small> : null}</span>;
}
