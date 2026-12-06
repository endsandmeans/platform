"use client";
import { createContext, useContext, type ReactNode } from "react";
import { copy } from "../copy";
import { FormControl } from "./bootstrap";
import { slot } from "../appearance";

import { editionLink, type Edition } from "../sharedView";

const DataVersion = createContext<Edition | null>(null);

export const usePublishedEdition = () => useContext(DataVersion);

export const useEditionLink = (href: string) => editionLink(href, useContext(DataVersion));

export function PublishedDataScope({
  edition,
  children,
}: {
  edition: Edition | null;
  children: ReactNode;
}) {
  return (
    <DataVersion value={edition}>
      <div data-ui="PublishedDataScope">{children}</div>
    </DataVersion>
  );
}

export function PublishedDataVersion() {
  const version = useContext(DataVersion)?.version;
  return version ? (
    <small
      data-ui="PublishedDataVersion"
      data-version={version}
      {...slot("publicationVersion")}
    >
      {copy.publishedDataVersion(version)}
    </small>
  ) : null;
}

export function EditionFormFields() {
  const edition = useContext(DataVersion);
  return edition && <>
    <FormControl data-ui="EditionFormFields" type="hidden" name="data_version" value={edition.version} />
    <FormControl type="hidden" name="as_of" value={edition.day} />
  </>;
}
