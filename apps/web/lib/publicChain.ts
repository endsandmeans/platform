import templates from "../ui/claim-templates.json";
import { sourceCitation } from "../ui/citations";
import { display } from "../ui/format";
import { uuid, type Edge } from "./research";

export type PublicChainStep = Pick<Edge,
  "id" | "subject" | "object" | "src" | "dst" | "src_source_id" | "dst_source_id" |
  "src_attribute_id" | "dst_attribute_id" | "source_id" | "assertion_id" |
  "classification" | "challenged" | "amount" | "currency" | "filter_start_period">;

type CitedToken = { text: string; href: string };
export type ChainSentence = Array<string | CitedToken>;

function sentence(edge: PublicChainStep): ChainSentence | null {
  if (edge.classification !== "documented" || edge.challenged || !edge.currency || edge.amount == null)
    return null;
  const evidenceIds = [edge.id, edge.source_id, edge.src_attribute_id, edge.src_source_id,
    edge.dst_attribute_id, edge.dst_source_id];
  if (edge.assertion_id !== edge.id || !evidenceIds.every(id => id && uuid(id))) return null;
  const transfer = sourceCitation(edge);
  const payer = sourceCitation({ source_id: edge.src_source_id ?? null, attribute_id: edge.src_attribute_id });
  const recipient = sourceCitation({ source_id: edge.dst_source_id ?? null, attribute_id: edge.dst_attribute_id });
  if (!transfer || !payer || !recipient || !edge.src || !edge.dst) return null;
  const fields: Record<string, CitedToken> = {
    $payer: { text: edge.src, href: payer.href },
    $recipient: { text: edge.dst, href: recipient.href },
    $amount: { text: display.number(edge.amount) + " " + edge.currency, href: transfer.href },
  };
  const period = edge.filter_start_period && display.period(edge.filter_start_period);
  if (period) fields.$period = { text: period, href: transfer.href };
  const template = period ? templates.public_chain_v1.dated_transfer : templates.public_chain_v1.transfer;
  return renderCitedTokens(template, fields);
}

export function renderCitedTokens(template: string[], fields: Record<string, CitedToken>): ChainSentence {
  return template.map(token => {
    if (!token.startsWith("$")) {
      if (/\p{N}/u.test(token)) throw new Error("Uncited number in chain template");
      return token;
    }
    if (!fields[token]?.text || !fields[token]?.href) throw new Error("Missing cited chain token " + token);
    return fields[token];
  });
}

export function publicChain(path: PublicChainStep[], incoming: boolean): ChainSentence[] {
  if (path.length < 2) return [];
  const ordered = incoming ? [...path].reverse() : path;
  const sentences: ChainSentence[] = [];
  for (const [i, edge] of ordered.entries()) {
    if (i > 0 && ordered[i - 1].object !== edge.subject) return [];
    const step = sentence(edge);
    if (!step) return [];
    sentences.push(step);
  }
  return sentences;
}
