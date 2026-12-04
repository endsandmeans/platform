"use client";
import { createContext, useContext, type ReactNode } from "react";
import { copy } from "../copy";
import { slot } from "../appearance";

const DataVersion = createContext<string | null>(null);

export function PublishedDataScope({
  version,
  children,
}: {
  version: string | null;
  children: ReactNode;
}) {
  return (
    <DataVersion value={version}>
      <div data-ui="PublishedDataScope">{children}</div>
    </DataVersion>
  );
}

export function PublishedDataVersion() {
  const version = useContext(DataVersion);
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
