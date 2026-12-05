"use client";
import { useOfficialIdentifiers,identifierText } from "./OfficialName";
import { RouteLink } from "./bootstrap";
import { useEditionLink } from "./PublishedDataVersion";
import { slot } from "../appearance";
import type { ReactNode } from "react";
import type { ControlName } from "../registry";

export function ResearchLink({
  control,
  href,
  children,
  current,
  accessibleName,
  describedBy,
  presentation,
  download,
}: {
  control: ControlName;
  href: string;
  children: ReactNode;
  current?: boolean;
  accessibleName?: string;
  describedBy?: string;
  presentation?: "skipLink" | "brandLink";
  download?: boolean;
}) {
  const identifiers=useOfficialIdentifiers();
  const entity=href.match(/^\/entity\/([a-f0-9-]{36})(?:[?#]|$)/i)?.[1];
  const filed=entity ? identifiers.get(entity) : undefined;
  const suffix=typeof children==="string" && filed?.some(r=>r.name===children) ? identifierText(filed) : "";
  const destination = useEditionLink(href);
  return (
    <RouteLink
      prefetch={false}
      download={download}
      {...(presentation
        ? slot(presentation)
        : current
          ? slot("currentNavigationLink")
          : undefined)}
      data-ui="ResearchLink"
      data-control={control}
      href={destination}
      aria-label={accessibleName}
      aria-describedby={describedBy}
      aria-current={current ? "page" : undefined}
    >
      {children}{suffix && <small {...slot("officialIdentifierSuffix")}> {suffix}</small>}
    </RouteLink>
  );
}
