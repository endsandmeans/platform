import { Col } from "../primitives/bootstrap";
import { componentOptions, slot } from "../appearance";
import type { ReactNode } from "react";
import { BodyText } from "../primitives/ResearchContent";
export function ResearchPage({
  section,
  title,
  description,
  summary,
  lead,
  reading = false,
  children,
}: {
  section?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  reading?: boolean;
  summary?: ReactNode;
  lead?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Col
      as="article"
      {...(reading ? componentOptions.readingColumn : undefined)}
      data-ui="ResearchPage"
      {...(reading ? slot("readingColumn") : undefined)}
    >
      <header {...slot("pageHeader")}>
        <div>
          {section && <p {...slot("sectionLabel")}>{section}</p>}
          <h1 {...slot("pageTitle")}>{title}</h1>
          {lead && <p {...slot("pageLead")}>{lead}</p>}
          {description && <BodyText>{description}</BodyText>}
        </div>
        {summary}
      </header>
      {children}
    </Col>
  );
}
