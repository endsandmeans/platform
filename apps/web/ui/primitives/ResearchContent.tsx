import { slot, componentOptions } from "../appearance";
import type { ReactNode } from "react";
import type { ControlName } from "../registry";
import { Alert } from "./bootstrap";

export function ResearchLink({
  control,
  href,
  children,
  current,
  presentation,
}: {
  control: ControlName;
  href: string;
  children: ReactNode;
  current?: boolean;
  presentation?: "skipLink" | "brandLink";
}) {
  return (
    <a
      {...(presentation
        ? slot(presentation)
        : current
          ? slot("currentNavigationLink")
          : undefined)}
      data-ui="ResearchLink"
      data-control={control}
      href={href}
      aria-current={current ? "page" : undefined}
    >
      {children}
    </a>
  );
}
export function ResearchSection({
  title,
  action,
  children,
}: {
  title: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section data-ui="ResearchSection" {...slot("researchSection")}>
      <div {...slot("sectionHeader")}>
        <h2 {...slot("sectionHeading")}>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
export function BodyText({ children }: { children: ReactNode }) {
  return <p data-ui="BodyText">{children}</p>;
}
export function SupportingText({ children }: { children: ReactNode }) {
  return (
    <p data-ui="SupportingText" {...slot("supportingText")}>
      {children}
    </p>
  );
}
export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <Alert
      data-ui="EmptyState"
      {...componentOptions.emptyState}
      {...slot("emptyState")}
    >
      {children}
    </Alert>
  );
}
export function RecordFields({
  entries,
}: {
  entries: ReadonlyArray<readonly [string, ReactNode]>;
}) {
  return (
    <dl data-ui="RecordFields" {...slot("fieldsList")}>
      {entries.map(([label, value]) => (
        <div {...slot("fieldRow")} key={label}>
          <dt {...slot("fieldName")}>{label}</dt>
          <dd {...slot("fieldValue")}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
export function MetricGroup({
  title,
  entries,
}: {
  title?: string;
  entries: ReadonlyArray<readonly [string, ReactNode]>;
}) {
  return (
    <div data-ui="MetricGroup">
      {title && <h3 {...slot("metricHeading")}>{title}</h3>}
      <dl {...slot("metricList")}>
        {entries.map(([label, value]) => (
          <div key={label} {...slot("metricEntry")}>
            <dt {...slot("metricLabel")}>{label}</dt>
            <dd {...slot("metricValue")}>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
export type ListEntry = {
  id: string;
  title: ReactNode;
  description?: ReactNode;
  label?: ReactNode;
  href?: string;
};
export function RecordList({
  entries,
  control,
  ranked = false,
  directory = false,
}: {
  entries: ListEntry[];
  control?: ControlName;
  ranked?: boolean;
  directory?: boolean;
}) {
  const List = ranked ? "ol" : "ul";
  return (
    <List
      data-ui="RecordList"
      {...slot(
        directory
          ? "directoryList"
          : ranked
            ? "rankedRecordList"
            : "recordList",
      )}
    >
      {entries.map((e) => (
        <li {...slot(directory ? "directoryEntry" : "recordRow")} key={e.id}>
          {e.label && <small {...slot("recordLabel")}>{e.label}</small>}
          {e.href && control ? (
            <ResearchLink href={e.href} control={control}>
              {e.title}
            </ResearchLink>
          ) : (
            e.title
          )}
          {e.description && (
            <div {...slot("recordDescription")}>{e.description}</div>
          )}
        </li>
      ))}
    </List>
  );
}
export function DiscoveryColumns({
  network,
  campaigns,
}: {
  network: ReactNode;
  campaigns: ReactNode;
}) {
  return (
    <div data-ui="DiscoveryColumns" {...slot("discoveryColumns")}>
      <div {...slot("featuredNetworkColumn")}>{network}</div>
      <div {...slot("rankedCampaignsColumn")}>{campaigns}</div>
    </div>
  );
}
