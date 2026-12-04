import {
  metricHref,
  metricName,
  metricVersion,
  type MetricId,
} from "../../lib/metrics";
import { copy } from "../copy";
import { CitedValue } from "./Citations";
import { sharedSourceCitation, type Citation } from "../citations";
import { slot, componentOptions } from "../appearance";
import type { ReactNode } from "react";
import type { ControlName } from "../registry";
import {
  RouteLink,
  Row,
  Col,
  ListGroup,
  ListGroupItem,
  Stack,
  Alert,
} from "./bootstrap";

export function ResearchLink({
  control,
  href,
  children,
  current,
  accessibleName,
  presentation,
  download,
}: {
  control: ControlName;
  href: string;
  children: ReactNode;
  current?: boolean;
  accessibleName?: string;
  presentation?: "skipLink" | "brandLink";
  download?: boolean;
}) {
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
      href={href}
      aria-label={accessibleName}
      aria-current={current ? "page" : undefined}
    >
      {children}
    </RouteLink>
  );
}
export function ResearchSection({
  title,
  action,
  id,
  children,
}: {
  title: ReactNode;
  action?: ReactNode;
  id?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} data-ui="ResearchSection" {...slot("researchSection")}>
      <Stack direction="horizontal" {...slot("sectionHeader")}>
        <h2 {...slot("sectionHeading")}>{title}</h2>
        {action}
      </Stack>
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
  citation: panelCitation,
}: {
  citation?: Citation | null;
  entries: ReadonlyArray<readonly [string, ReactNode, (Citation | null)?]>;
}) {
  const citations = entries.map((e) =>
    e[2] === undefined ? panelCitation : e[2],
  );
  const citation = entries.every((e) => e[2] === undefined)
    ? panelCitation
    : sharedSourceCitation(citations);
  return (
    <div data-ui="RecordFields">
      {citation && <CitedValue value={null} citation={citation} markerOnly />}
      <dl {...slot("fieldsList")}>
        {entries.map(([label, value, fieldCitation]) => (
          <Row {...slot("fieldRow")} key={label}>
            <Col as="dt" {...componentOptions.fieldName} {...slot("fieldName")}>
              {label}
            </Col>
            <Col
              as="dd"
              {...componentOptions.fieldValue}
              {...slot("fieldValue")}
            >
              {citation ? (
                (value ?? copy.valueUnknown)
              ) : (
                <CitedValue
                  value={value}
                  citation={
                    fieldCitation === undefined
                      ? (panelCitation ?? null)
                      : fieldCitation
                  }
                />
              )}
            </Col>
          </Row>
        ))}
      </dl>
    </div>
  );
}
export function MetricGroup({
  title,
  unreconciled = false,
  entries,
}: {
  title?: string;
  unreconciled?: boolean;
  entries: ReadonlyArray<readonly [string, ReactNode, Citation | null]>;
}) {
  const shared = sharedSourceCitation(entries.map((entry) => entry[2]));
  return (
    <div data-ui="MetricGroup">
      {shared && <CitedValue value={null} citation={shared} markerOnly />}
      {title && <h3 {...slot("metricHeading")}>{title}</h3>}
      {unreconciled && <SupportingText>{copy.unreconciledTotals}</SupportingText>}
      <dl {...slot("metricList")}>
        {entries.map(([label, value, citation]) => (
          <div key={label} {...slot("metricEntry")}>
            <dt {...slot("metricLabel")}>{label}</dt>
            <dd {...slot("metricValue")}>
              {shared ? (
                (value ?? copy.valueUnknown)
              ) : (
                <CitedValue value={value} citation={citation} />
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
export type ListEntry = {
  anchor?: string;
  id: string;
  title: ReactNode;
  titleCitation?: Citation | null;
  citation: Citation | null;
  description?: ReactNode;
  label?: ReactNode;
  href?: string;
};
export function RecordList({
  order,
  entries,
  control,
  ranked = false,
  directory = false,
}: {
  order: MetricId;
  entries: ListEntry[];
  control?: ControlName;
  ranked?: boolean;
  directory?: boolean;
}) {
  const shared = sharedSourceCitation(entries.map((e) => e.citation));
  const List = directory ? Row : ListGroup;
  const Item = directory ? Col : ListGroupItem;
  return (
    <div data-ui="RecordList">
      <MetricMethodLink metric={order} />
      {shared && <CitedValue value={null} citation={shared} markerOnly />}
      <List
        as={ranked ? "ol" : "ul"}
        {...(directory
          ? componentOptions.directoryGrid
          : componentOptions.recordList)}
        numbered={directory ? undefined : ranked}
        {...slot(
          directory
            ? "directoryList"
            : ranked
              ? "rankedRecordList"
              : "recordList",
        )}
      >
        {entries.map((e) => (
          <Item
            as="li"
            id={e.anchor}
            {...slot(directory ? "directoryEntry" : "recordRow")}
            key={e.id}
          >
            {e.label && <small {...slot("recordLabel")}>{e.label}</small>}
            {e.href && control ? (
              <ResearchLink href={e.href} control={control}>
                {e.title}
              </ResearchLink>
            ) : (
              e.title
            )}
            {e.titleCitation !== undefined && (
              <CitedValue value={null} citation={e.titleCitation} markerOnly />
            )}
            {e.description && (
              <div {...slot("recordDescription")}>{e.description}</div>
            )}
            {!shared && (
              <CitedValue value={null} citation={e.citation} markerOnly />
            )}
          </Item>
        ))}
      </List>
    </div>
  );
}
export function DiscoveryColumns({
  network,
  anchors,
}: {
  network: ReactNode;
  anchors: ReactNode;
}) {
  return (
    <Row data-ui="DiscoveryColumns" {...slot("discoveryColumns")}>
      <Col
        {...componentOptions.featuredNetworkColumn}
        {...slot("featuredNetworkColumn")}
      >
        {network}
      </Col>
      <Col
        {...componentOptions.rankedNetworkAnchorsColumn}
        {...slot("rankedNetworkAnchorsColumn")}
      >
        {anchors}
      </Col>
    </Row>
  );
}

export function MetricMethodLink({ metric }: { metric: MetricId }) {
  return (
    <small data-ui="MetricMethodLink" {...slot("metricMethodLink")}>
      <ResearchLink control="open-metric-definition" href={metricHref(metric)}>
        {copy.namedMetricVersion(metricName(metric), metricVersion(metric))}
      </ResearchLink>
    </small>
  );
}
