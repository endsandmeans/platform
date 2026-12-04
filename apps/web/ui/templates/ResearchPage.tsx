import { slot } from "../appearance";
import type { ReactNode } from "react";
import { BodyText } from "../primitives/ResearchContent";
export function ResearchPage({
  section,
  title,
  description,
  summary,
  reading = false,
  children,
}: {
  section?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  reading?: boolean;
  summary?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <article
      data-ui="ResearchPage"
      {...(reading ? slot("readingColumn") : undefined)}
    >
      <header {...slot("pageHeader")}>
        <div>
          {section && <p {...slot("sectionLabel")}>{section}</p>}
          <h1 {...slot("pageTitle")}>{title}</h1>
          {description && <BodyText>{description}</BodyText>}
        </div>
        {summary}
      </header>
      {children}
    </article>
  );
}
