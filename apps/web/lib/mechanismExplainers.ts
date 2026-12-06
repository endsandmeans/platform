import registry from "../ui/mechanism-explainers.json";
import { routes } from "../ui/navigation";

export type ExplainerTopic = keyof typeof registry.editions["1"]["articles"];
type Article = typeof registry.editions["1"]["articles"][ExplainerTopic];
export const explainerVersion = "1";
export const explainerTopics = Object.keys(registry.editions["1"].articles) as ExplainerTopic[];
export const explainerWords = registry.wording;

type Edition = {
  review: {date: string; scope: string};
  sources: Record<string, typeof registry.editions["1"]["sources"]["registration"]>;
  articles: Record<string, Article>;
};

export function explainerEdition(version: string): Edition | undefined {
  const editions: Record<string, Edition> = registry.editions;
  return Object.hasOwn(editions, version) ? editions[version] : undefined;
}

export function explainerSource(key: string, edition: Edition) {
  return Object.hasOwn(edition.sources, key) ? edition.sources[key] : undefined;
}

export function hasExplainerSources(article: Article, edition: Edition) {
  return Boolean(article.title && article.paragraphs.length && article.paragraphs.every(paragraph =>
    paragraph.text.trim() && paragraph.citations.length && paragraph.citations.every(key => {
      const source = explainerSource(key, edition);
      return source?.url && source.title && source.locator && source.publisher;
    })));
}

export function explainerArticle(topic: string, version: string) {
  const edition = explainerEdition(version);
  if (!edition || !Object.hasOwn(edition.articles, topic)) return;
  const article = edition.articles[topic];
  if (hasExplainerSources(article, edition)) return article;
}

export function explainerHref(topic: ExplainerTopic) {
  const query = new URLSearchParams({explainer: topic, explainer_version: explainerVersion});
  return routes.methodology + "?" + query + "#mechanism-explainers";
}
