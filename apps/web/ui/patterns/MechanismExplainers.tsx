import {
  explainerArticle, explainerHref, explainerEdition, explainerSource, explainerTopics,
  explainerVersion, explainerWords, type ExplainerTopic,
} from "../../lib/mechanismExplainers";
import { mechanismMethods } from "../../lib/mechanismMethods";
import { copy } from "../copy";
import { BodyText, ResearchLink, ResearchSection, SupportingText } from "../primitives/ResearchContent";

export function ExplainerLink({topic}: {topic: ExplainerTopic}) {
  const article = explainerArticle(topic, explainerVersion);
  if (!article) return null;
  return <span data-ui="ExplainerLink"><ResearchLink control="open-editorial-explainer" href={explainerHref(topic)}>
    {article.title}
  </ResearchLink></span>;
}

export function MechanismExplainers({topic, version, metric, metricVersion}: {
  topic: string; version: string; metric: string; metricVersion: string;
}) {
  const label = mechanismMethods.find(id => id === metric);
  if (!topic && !version && metric && !label) return null;
  const requested = topic || label;
  const edition = version || (label && !topic ? metricVersion : explainerVersion);
  const catalog = explainerEdition(edition);
  const article = requested ? explainerArticle(requested, edition) : undefined;
  return <div data-ui="MechanismExplainers">
    <ResearchSection id="mechanism-explainers" title={article?.title ?? explainerWords.heading}>
      {article && catalog ? <>
        {article.paragraphs.map(paragraph => <BodyText key={paragraph.text}>
          {paragraph.text}{paragraph.citations.map(key => {
            const source = explainerSource(key, catalog)!;
            return <span key={key}>{copy.separator}<ResearchLink control="open-explainer-reference" href={source.url}>
              {source.publisher}{copy.separator}{source.title}{copy.separator}{source.locator}
            </ResearchLink></span>;
          })}
        </BodyText>)}
        <SupportingText>{explainerWords.edition} {edition}{copy.separator}{explainerWords.reviewed} {catalog.review.date}</SupportingText>
      </> : requested || version ? <BodyText>{explainerWords.unavailable}</BodyText> :
        explainerTopics.map(id => <BodyText key={id}><ExplainerLink topic={id} /></BodyText>)}
    </ResearchSection>
  </div>;
}
